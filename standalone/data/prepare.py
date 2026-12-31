from osmdata import *
from shapely.geometry import Polygon, box, LineString
import networkx as nx, math, random

random.seed(45)
bounds = box(-1250, -1220, 1250, 1220)


def coords(line):
    return [[round(x), round(y)] for x, y in line]


def polys(p):
    p = p.buffer(0).intersection(bounds).simplify(1.5)
    if p.is_empty:
        return []
    return [
        coords(g.exterior.coords)
        for g in ([p] if p.geom_type == "Polygon" else p.geoms)
        if g.geom_type == "Polygon" and g.area > 32
    ]


a = ways[154016199][0]
b = ways[254043856][0] + ways[254043859][0]
river = Polygon(a + b)
print("river", polys(river)[0][:18])
buildings = []
parks = []
roads = []
rail = []
G = nx.Graph()
for i, (p, t) in ways.items():
    if len(p) < 2:
        continue
    if len(p) > 3 and p[0] == p[-1]:
        if "building" in t:
            try:
                h = round(
                    float(
                        t.get(
                            "height",
                            str(
                                3.3
                                * float(t.get("building:levels", random.randint(2, 6)))
                            ),
                        ).replace(" m", "")
                    )
                )
            except:
                h = 12
            for poly in polys(Polygon(p)):
                buildings.append([min(115, max(h, 4)), poly])
        if t.get("leisure") in ["park", "garden", "pitch"] or t.get("landuse") in [
            "grass",
            "forest",
        ]:
            parks.extend(polys(Polygon(p)))
    r = t.get("highway")
    if r not in [
        "motorway",
        "trunk",
        "primary",
        "secondary",
        "tertiary",
        "residential",
        "unclassified",
        "living_street",
        "service",
        "pedestrian",
        "cycleway",
        "footway",
        "trunk_link",
        "primary_link",
        "secondary_link",
        "motorway_link",
    ]:
        continue
    rank = (
        0
        if r in ["service", "pedestrian", "cycleway", "footway"]
        else (
            1
            if r in ["residential", "unclassified", "living_street"]
            else 3 if r in ["motorway", "primary", "trunk"] else 2
        )
    )
    name = t.get("name", "")
    bridge = next(
        (
            n
            for n in ["Steel", "Burnside", "Hawthorne", "Morrison", "Broadway"]
            if n + " Bridge" in name
        ),
        None,
    )
    if rank or r == "service":
        roads.append([rank, coords(LineString(p).simplify(1).coords), bridge])
    if (
        rank
        and t.get("access") not in ("no", "private")
        and t.get("motor_vehicle") != "no"
        and r not in ["motorway", "motorway_link"]
    ):
        for u, v in zip(p, p[1:]):
            if u == v or any(abs(x) > 1210 for x in (*u, *v)):
                continue
            G.add_edge(u, v, bridge=bridge, name=name)
G = G.subgraph(max(nx.connected_components(G), key=len)).copy()
N = list(G)
ids = {p: i for i, p in enumerate(N)}
roads.sort(key=lambda r: r[0])
print("nodes", len(N), "buildings", len(buildings), "streets", len(roads))
from collections import Counter

print(Counter(d["bridge"] for _, _, d in G.edges(data=True)))
for name in ["Hawthorne", "Morrison", "Burnside", "Steel"]:
    ps = [p for p, q, d in G.edges(data=True) if d["bridge"] == name]
    if ps:
        print(name, min(ps), max(ps))
for y in [-1100, -800, -500, -250, 0, 250, 500, 750, 1000]:
    print(y, river.intersection(LineString([(-1200, y), (1200, y)])).bounds)
for pt in [
    (-486, 25),
    (-450, 799),
    (565, -820),
    (824, 450),
    (665, 45),
    (-857, -497),
    (-800, 500),
    (865, -470),
]:
    p = min(N, key=lambda p: math.dist(pt, p))
    print(pt, p, ids[p], {v["name"] for v in G[p].values()})
json.dump(
    dict(
        buildings=buildings,
        roads=roads,
        parks=parks,
        river=polys(river),
        nodes=N,
        edges=[[ids[u], ids[v], d["bridge"]] for u, v, d in G.edges(data=True)],
    ),
    open("portland.json", "w"),
    separators=(",", ":"),
)
