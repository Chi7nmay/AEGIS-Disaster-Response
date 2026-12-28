import glob, json

e = {}
for f in sorted(glob.glob("data/osm*.json")):
    for item in json.load(open(f))["elements"]:
        e[item["type"], item["id"]] = item


def xy(lon, lat):
    return round((lon + 122.669) * 78050), round((45.523 - lat) * 111130)


nodes = {i: xy(d["lon"], d["lat"]) for (k, i), d in e.items() if k == "node"}
ways = {
    i: ([nodes[n] for n in d["nodes"]], d.get("tags", {}))
    for (k, i), d in e.items()
    if k == "way"
}
if __name__ == "__main__":
    for (k, i), o in e.items():
        t = o.get("tags", {})
        if k == "relation" and (t.get("water") or t.get("natural") == "water"):
            print(
                i,
                t.get("name"),
                t.get("water"),
                [
                    (m["ref"], ways[m["ref"]][0][0], ways[m["ref"]][0][-1])
                    for m in o["members"]
                    if m["ref"] in ways and m["role"] == "outer"
                ][:30],
            )
