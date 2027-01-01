"""Gangapur Dam, retrospective hourly prediction with exact clock-hour joins."""

from fetch import raw
import json, math
from pathlib import Path
import numpy as np
import pandas as pd
from netCDF4 import Dataset, num2date
from sklearn.ensemble import RandomForestRegressor, HistGradientBoostingRegressor
from sklearn.linear_model import Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
import sklearn, joblib

OUT = Path("models")


def load_levels():
    d = pd.read_csv(raw / "3", usecols=[1, 6, 10, 16, 17, 21, 22], chunksize=100000)
    a = pd.concat([x[x.Station == "Gangapur Dam"] for x in d])
    assert (
        a.columns[-1].endswith("(meter)")
        and a.District.eq("Nashik").all()
        and a.River.eq("Godavari").all()
    )
    assert np.allclose(a.Latitude, 20.05) and np.allclose(a.Longitude, 73.67972222)
    # Source has no timezone. Preserve the original string and use local wall hours.
    a["time"] = pd.to_datetime(a.iloc[:, 5], format="%d-%m-%Y %H:%M", errors="raise")
    a.to_csv(raw / "gangapur.csv", index=False)
    a = a.drop_duplicates("time", keep=False).set_index("time").sort_index()
    a = a[a.index.minute == 0]
    y = a.iloc[:, -1].astype(float).asfreq("h")
    # Causal screen only. Never use the next observation to accept the current one.
    return y.where(y.between(500, 700) & ~(y.diff().abs() > 1))


def rain():
    series = []
    for year in range(2022, 2026):
        with Dataset(raw / f"{year}.nc") as d:
            v = d["RAINFALL"]
            assert v.units == "mm"
            t = d["TIME"]
            dates = pd.to_datetime([str(x)[:10] for x in num2date(t[:], t.units)])
            assert len(dates) == 365 + int(year == 2024) and dates.year.min() == year
            i, j = [
                np.argmin(abs(d[k][:] - p))
                for k, p in [("LATITUDE", 20.05), ("LONGITUDE", 73.67972222)]
            ]
            series.append(pd.Series(v[:, i, j].filled(np.nan), index=dates))
    return pd.concat(series)


def features(y, r):
    x = pd.DataFrame({"now": y})
    for h in [1, 3, 6, 12, 24, 48]:
        x[f"lag{h}"] = y.shift(h)
    for h in [6, 24]:
        x[f"mean{h}"] = y.rolling(h).mean()
        x[f"max{h}"] = y.rolling(h).max()
        x[f"rate{h}"] = (y - y.shift(h)) / h
    for h in [1, 3, 7]:
        x[f"rain{h}d"] = r.rolling(h).sum().shift(3).reindex(y.index.normalize()).values
    phase = 2 * np.pi * y.index.dayofyear / 365.25
    x["sin"] = np.sin(phase)
    x["cos"] = np.cos(phase)
    return x


def split(x, y, h):
    z = x.assign(target=y.shift(-h)).dropna()
    for lo, hi in [
        ("2022-01-01", "2024-01-01"),
        ("2024-01-01", "2024-09-01"),
        ("2024-09-01", "2025-01-01"),
        ("2025-01-01", "2026-01-01"),
    ]:
        yield z[
            (z.index >= pd.Timestamp(lo) + pd.Timedelta(hours=48))
            & (z.index + pd.Timedelta(hours=h) < pd.Timestamp(hi))
        ]


def score(y, p, cut, q):
    err = np.abs(y - p)
    a, b = y >= cut, p >= cut
    tp = int((a & b).sum())
    return dict(
        mae=float(err.mean()),
        rmse=float(np.sqrt(np.mean(err**2))),
        highMAE=float(err[a].mean()) if a.any() else None,
        highN=int(a.sum()),
        missed=int((a & ~b).sum()),
        falseAlerts=int((~a & b).sum()),
        precision=tp / int(b.sum()) if b.any() else None,
        recall=tp / int(a.sum()) if a.any() else None,
        radius=q,
        coverage=float((err <= q).mean()),
    )


def export(m):
    if m is None:
        return dict(type="hold")
    if isinstance(m, RandomForestRegressor):
        return dict(
            type="forest",
            trees=[
                [
                    [int(l), int(r), int(f), float(t), float(v.item())]
                    for l, r, f, t, v in zip(
                        a.tree_.children_left,
                        a.tree_.children_right,
                        a.tree_.feature,
                        a.tree_.threshold,
                        a.tree_.value,
                    )
                ]
                for a in m.estimators_
            ],
        )
    if isinstance(m, HistGradientBoostingRegressor):
        return dict(
            type="boost",
            bias=m._baseline_prediction.item(),
            trees=[
                [
                    [
                        int(n["left"]),
                        int(n["right"]),
                        -1 if n["is_leaf"] else int(n["feature_idx"]),
                        float(n["num_threshold"]),
                        float(n["value"]),
                    ]
                    for n in a[0].nodes
                ]
                for a in m._predictors
            ],
        )
    w = m[1].coef_ / m[0].scale_
    return dict(
        type="ridge", w=w.tolist(), bias=float(m[1].intercept_ - w @ m[0].mean_)
    )


def main():
    y = load_levels()
    r = rain()
    x = features(y, r)
    result = dict(
        version="Gangapur 1.0",
        sklearn=sklearn.__version__,
        features=list(x),
        raw=len(pd.read_csv(raw / "gangapur.csv")),
        valid=int(y.count()),
        missing=int(y.isna().sum()),
        models={},
    )
    for h in [6, 12, 24]:
        train, val, cal, test = split(x, y, h)
        data = [
            (d.iloc[:, :-1].values, d.target.values) for d in (train, val, cal, test)
        ]
        X, Y = data[0]
        cut = float(np.quantile(Y, 0.9))
        candidates = {
            "Persistence": None,
            "Ridge": make_pipeline(StandardScaler(), Ridge(alpha=25)),
            "RF": RandomForestRegressor(
                n_estimators=40,
                max_depth=7,
                min_samples_leaf=20,
                random_state=42,
                n_jobs=2,
            ),
            "HistGB": HistGradientBoostingRegressor(
                max_iter=75, max_leaf_nodes=12, early_stopping=False, random_state=42
            ),
        }
        fitted = {}
        scores = {}
        for name, m in candidates.items():
            if m is not None:
                m.fit(X, Y - X[:, 0])

            def predict(a):
                return a[:, 0] + (m.predict(a) if m is not None else 0)

            preds = [predict(a) for a, _ in data]
            fitted[name] = preds
            scores[name] = dict(validation=float(np.mean(abs(preds[1] - data[1][1]))))
        winner = min(scores, key=lambda k: scores[k]["validation"])
        for name, p in fitted.items():
            scores[name].update(
                score(
                    data[3][1],
                    p[3],
                    cut,
                    float(
                        np.sort(abs(p[2] - data[2][1]))[
                            math.ceil((len(cal) + 1) * 0.9) - 1
                        ]
                    ),
                )
            )
        joblib.dump(candidates, OUT / f"gangapur-{h}.joblib")
        result["models"][h] = dict(
            selected=winner,
            metrics=scores,
            highCut=cut,
            counts=[len(d) for d in (train, val, cal, test)],
            export=export(candidates[winner]),
        )
        print(h, winner, scores, flush=True)
    # Fixed daily snapshots from the held-out year, no interpolation across missing windows.
    w = pd.concat(
        [
            pd.DataFrame(json.loads((raw / str(n)).read_text())["hourly"])
            for n in [31, 40]
        ],
        axis=1,
    )
    w = w.loc[:, ~w.columns.duplicated(keep="last")]
    assert (
        w.time.tolist()
        == pd.date_range("2025-01-01", "2026-01-01", freq="h", inclusive="left")
        .strftime("%Y-%m-%dT%H:%M")
        .tolist()
    )
    assert w["precipitation"].notna().all()
    rows = []
    for t, row in x.loc["2025-06":"2025-09"].dropna().iterrows():
        if t.hour != 12:
            continue
        ix = int((t - pd.Timestamp("2025-01-01")).total_seconds() / 3600) - 6
        rows.append(
            dict(
                time=str(t),
                features=row.tolist(),
                obs=[
                    (
                        float(y[t + pd.Timedelta(hours=h)])
                        if pd.notna(y[t + pd.Timedelta(hours=h)])
                        else None
                    )
                    for h in [6, 12, 24]
                ],
                soil=w["soil_moisture_0_to_7cm"].iloc[ix],
                eraRain=w["precipitation"].iloc[ix - 23 : ix + 1].sum(),
            )
        )
    result["replay"] = rows
    (OUT / "forecast.json").write_text(json.dumps(result, allow_nan=False))


if __name__ == "__main__":
    main()
