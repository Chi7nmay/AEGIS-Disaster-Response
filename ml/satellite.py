"""Small-data SAR segmentation. Exclude JRC water and unknown hand labels."""

import json, joblib
from pathlib import Path
from fetch import raw, urls
import numpy as np
import rasterio as rio
from scipy.ndimage import uniform_filter
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import confusion_matrix


def features(db):
    vv, vh = np.clip(db, -55, 20)
    return np.stack(
        [
            vv,
            vh,
            vv - vh,
            uniform_filter(vv, 5),
            uniform_filter(vh, 5),
            uniform_filter(vv, 11),
        ],
        axis=-1,
    )


def chip(i):
    with rio.open(raw / str(45 + 2 * i)) as a, rio.open(
        raw / str(46 + 2 * i)
    ) as b, rio.open(raw / str(117 + i)) as c:
        assert (
            a.crs == b.crs == c.crs
            and a.transform.almost_equals(b.transform)
            and a.transform.almost_equals(c.transform)
        )
        db = a.read()
        label = b.read(1)
        valid = np.isfinite(db).all(axis=0) & (label >= 0) & (c.read(1) == 0)
        assert set(np.unique(label)) <= {-1, 0, 1}
        return features(np.nan_to_num(db)), label, valid


def metrics(y, p):
    tn, fp, fn, tp = map(int, confusion_matrix(y, p, labels=[0, 1]).ravel())
    return dict(
        iou=tp / (tp + fp + fn),
        dice=2 * tp / (2 * tp + fp + fn),
        precision=tp / max(tp + fp, 1),
        recall=tp / (tp + fn),
        fpr=fp / (fp + tn),
        fnr=fn / (tp + fn),
        pixels=len(p),
        tp=tp,
        fp=fp,
        fn=fn,
        tn=tn,
    )


def train():
    x = []
    y = []
    rng = np.random.default_rng(42)
    split = {"train": [], "validation": [], "test": []}
    for i in range(36):
        place = urls[44 + 2 * i].split("/")[-1].split("_")[0]
        group = {"India": "test", "USA": "validation"}.get(place, "train")
        split[group].append(i)
        if group != "train":
            continue
        f, l, valid = chip(i)
        for k in (0, 1):
            v = f[valid & (l == k)]
            subset = rng.choice(len(v), size=min(3500, len(v)), replace=False)
            x.append(v[subset])
            y.extend([k] * len(subset))
    m = HistGradientBoostingClassifier(
        max_iter=65, max_leaf_nodes=15, random_state=42, early_stopping=False
    )
    m.fit(np.concatenate(x), y)

    def evaluate(group):
        ys = []
        ps = []
        for i in split[group]:
            f, l, v = chip(i)
            ys.append(l[v])
            ps.append(m.predict_proba(f[v])[:, 1])
        return np.concatenate(ys), np.concatenate(ps)

    a, b = evaluate("validation")
    cut = max([0.25, 0.4, 0.5, 0.65, 0.8, 0.9], key=lambda k: metrics(a, b >= k)["iou"])
    c, d = evaluate("test")
    card = dict(
        version="SAR 1.0",
        split=split,
        threshold=cut,
        samples=len(y),
        validation=metrics(a, b >= cut),
        india=metrics(c, d >= cut),
    )
    print(card)
    Path("models/sar.json").write_text(json.dumps(card, indent=2))
    joblib.dump(m, "models/sar.joblib")
    return m, cut


def local(m, cut):
    Path("data/interim").mkdir(exist_ok=True)
    for i in range(154, 164):
        with rio.open(raw / str(i)) as a:
            z = a.read()
            valid = (z[:2] > 0).all(axis=0) & (z[2] > 0)
            f = features(10 * np.log10(np.clip(z[:2], 1e-6, None)))
            out = np.full(a.shape, 255, dtype="uint8")
            out[valid] = (m.predict_proba(f[valid])[:, 1] >= cut).astype("uint8")
            with rio.open(
                f"data/interim/{i}.tif",
                "w",
                driver="GTiff",
                width=a.width,
                height=a.height,
                crs=a.crs,
                transform=a.transform,
                count=1,
                dtype="uint8",
                nodata=255,
                compress="deflate",
            ) as dst:
                dst.write(out, 1)


if __name__ == "__main__":
    local(*train())
