import pandas as pd
from pathlib import Path
from fetch import raw


def inventory():
    cols = [
        "Station",
        "District",
        "River",
        "Basin",
        "Latitude",
        "Longitude",
        "Agency",
        "RL_of_zeroGauge",
        "MeanSeaLevel",
    ]
    rows = []
    for n in [3, 18, 19, 20]:
        for chunk in pd.read_csv(raw / str(n), chunksize=75000, low_memory=False):
            assert chunk.columns[-1].endswith("(meter)")
            for meta, g in chunk.groupby(cols, dropna=False):
                key = dict(zip(cols, meta))
                key["source"] = n
                times = pd.to_datetime(
                    g["Data Acquisition Time"], format="%d-%m-%Y %H:%M", errors="coerce"
                )
                rows.append(
                    dict(**key, count=len(g), start=times.min(), end=times.max())
                )
    x = (
        pd.DataFrame(rows)
        .groupby(cols + ["source"], dropna=False)
        .agg({"count": "sum", "start": "min", "end": "max"})
    )
    x.to_csv("data/manifests/stations.csv")
    print(x.groupby(level="source")["count"].agg(["size", "sum"]))


if __name__ == "__main__":
    inventory()
