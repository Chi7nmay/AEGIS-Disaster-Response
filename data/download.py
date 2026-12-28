from urllib.request import Request, urlopen
from pathlib import Path
import time


def get(w, s, e, n, name):
    p = Path("data/" + name + ".json")
    if not p.exists():
        time.sleep(1)
        try:
            url = "https://api.openstreetmap.org/api/0.6/map.json?bbox=" + ",".join(
                f"{x:.6f}" for x in [w, s, e, n]
            )
            with urlopen(
                Request(url, headers={"User-Agent": "Aegis-Educational-Drill/1.0"}),
                timeout=90,
            ) as f:
                p.write_bytes(f.read())
        except Exception as err:
            print(name, err, flush=True)
            if getattr(err, "code", 0) == 400 and len(name) < 9:
                if (e - w) * 0.7 > n - s:
                    get(w, s, (w + e) / 2, n, name + "W")
                    get((w + e) / 2, s, e, n, name + "E")
                else:
                    get(w, s, e, (s + n) / 2, name + "S")
                    get(w, (s + n) / 2, e, n, name + "N")
            return
    print(name, p.stat().st_size, flush=True)


for i in [0, 1]:
    for j in [0, 1]:
        x = -122.685 + 0.016 * i
        y = 45.512 + 0.011 * j
        get(x, y, x + 0.016, y + 0.011, "osm" + str(i) + str(j))
