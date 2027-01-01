"""Intersect historical water candidates and estimated residential counts on a common local grid."""

from fetch import raw
import json
from pathlib import Path
import numpy as np
import rasterio as rio
from rasterio.features import rasterize
from rasterio.transform import from_bounds, rowcol
from rasterio.warp import reproject, Resampling
from scipy.ndimage import distance_transform_edt
from shapely.geometry import Polygon, LineString, Point

W, H = 2406, 1557
bounds = (73.779, 20.002, 73.802, 20.016)


def grid(ds, h, w, resampling):
    a = np.full((h, w), np.nan, dtype="float32")
    reproject(
        rio.band(ds, 1),
        a,
        dst_transform=from_bounds(*bounds, w, h),
        dst_crs="EPSG:4326",
        dst_nodata=np.nan,
        resampling=resampling,
    )
    return a


def facilities():
    data = json.load(open("nashik.osm.json"))["elements"]
    nodes = {
        x["id"]: ((x["lon"] - 73.779) * 104600, (20.016 - x["lat"]) * 111200)
        for x in data
        if x["type"] == "node"
    }
    out = []
    for e in data:
        t = e.get("tags", {})
        kind = t.get("amenity")
        if kind not in ("school", "hospital", "clinic", "police", "fire_station"):
            continue
        pts = [nodes[n] for n in e.get("nodes", []) if n in nodes]
        if e["type"] == "node":
            x, y = nodes[e["id"]]
        elif len(pts) > 2:
            x, y = Polygon(pts).centroid.coords[0]
        else:
            continue
        if 0 <= x < W and 0 <= y < H:
            out.append([round(x), round(y), kind, t.get("name", kind)])
    return out


def exposure(mask, pop):
    # Group by WorldPop cell. Allocate a cell count in proportion to overlapping area.
    return float(np.sum(mask * pop))


def build():
    m = json.load(open("map.json"))
    f = facilities()
    water = [Polygon(poly) for poly in m["layers"]["w"]] + [
        LineString(line).buffer(6) for line in m["layers"]["t"]
    ]

    def streams(h, w):
        return rasterize(
            water, out_shape=(h, w), transform=rio.Affine.scale(W / w, H / h)
        ).astype(bool)

    with rio.open(raw / "16") as d:
        dem = grid(d, 52, 80, Resampling.bilinear)
    assert np.isfinite(dem).all()
    y, x = np.gradient(dem, H / 52, W / 80)
    slope = np.degrees(np.arctan(np.hypot(y, x)))
    indices = distance_transform_edt(
        ~streams(52, 80), return_distances=False, return_indices=True
    )
    diff = dem - dem[tuple(indices)]
    with rio.open(raw / "27") as d:
        assert d.crs.to_epsg() == 4326
        people = grid(d, 17, 27, Resampling.nearest)
        # Exact source cells intersecting AOI, retained for fractional aggregation.
        window = rio.windows.from_bounds(*bounds, d.transform)
        window = rio.windows.Window(
            int(window.col_off),
            int(window.row_off),
            int(window.width) + 2,
            int(window.height) + 2,
        )
        p = d.read(1, window=window, masked=True).filled(0).clip(min=0)
        tr = d.window_transform(window)

    def flatten(a):
        return np.round(a.astype(float), 1).flatten().tolist()

    result = dict(
        facilities=f,
        terrain=flatten(dem),
        slope=flatten(slope),
        relative=flatten(diff),
        population=flatten(np.nan_to_num(people).clip(min=0)),
        scenes=[],
    )
    for n, feat in enumerate(json.loads((raw / "153").read_text())["features"]):
        with rio.open(f"data/interim/{154+n}.tif") as ds:
            assert np.allclose(ds.bounds, bounds)
            a = ds.read(1)
            h, w = a.shape
            assert not (a == 255).any()
            mask = (a == 1) & ~streams(h, w)

            # Separable longitude and latitude overlap fractions in the source grid.
            def fractions(offset, span, num, total):
                lo = offset + np.arange(num)[:, None] * span / num
                cell = np.arange(total)[None, :]
                return np.maximum(
                    0, np.minimum(lo + span / num, cell + 1) - np.maximum(lo, cell)
                )

            extent = rio.windows.from_bounds(*bounds, tr)
            weights = (
                fractions(extent.row_off, extent.height, h, p.shape[0])
                @ p
                @ fractions(extent.col_off, extent.width, w, p.shape[1]).T
            )
            hit = [
                k
                for k, (x, y, *_) in enumerate(f)
                if mask[min(h - 1, int(y * h / H)), min(w - 1, int(x * w / W))]
            ]
            risks = []
            for k, (u, v, *_) in enumerate(m["edges"]):
                x1, y1 = m["points"][u]
                x2, y2 = m["points"][v]
                seg = LineString([(x1, y1), (x2, y2)])
                for t in np.linspace(0, 1, max(2, int(seg.length / 4) + 2)):
                    x = x1 + t * (x2 - x1)
                    y = y1 + t * (y2 - y1)
                    if (
                        0 <= x < W
                        and 0 <= y < H
                        and mask[int(y * h / H), int(x * w / W)]
                    ):
                        risks.append(k)
                        break
            result["scenes"].append(
                dict(
                    time=feat["properties"]["datetime"],
                    w=w,
                    h=h,
                    pixels=np.flatnonzero(mask).tolist(),
                    edges=risks,
                    sites=hit,
                    estimated=round(exposure(mask, weights), 1),
                    area=round(mask.sum() * W * H / (w * h)),
                    coverage=round(weights.sum()),
                )
            )
    Path("models/geography.json").write_text(
        json.dumps(result, allow_nan=False, separators=(",", ":"))
    )


if __name__ == "__main__":
    build()
