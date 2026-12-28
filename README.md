# AEGIS • The last crossing

**A school shelter loses cell service. Can a volunteer get a request across town and bring back proof that someone saw it?**

[Open the public drill](https://aegis-portland-drill.lavishdace1026.chatgpt.site/) · [Watch the 29-second comparison](docs/AEGIS-demo.mp4) · [Run the two-minute drill](DEMO.md)

AEGIS lets students practice an outage on a Portland street map. Carry a made-up request by QR, close a bridge, watch the route change and return an assignment receipt. The exercise cannot contact responders or determine a safe route. Use fictional information only.

## Try it in a minute

1. **On one screen** select Old Town. Close Burnside in the bridge menu. Open **Lab → Terrain → Load active response route** to compare two pathfinding algorithms on that same road network.
2. **With a second device** preload both copies until offline ready. In **Lab → Citizen**, check the sample report and choose **Review in Operations**. Verify the street pin and priority. Create a QR. Scan from **Relay** on the second device, assign a unit, then scan the receipt back on the first.
3. **Challenge the strategy** in **Lab → Compare**. Try **Likely isolation** and **Wrong bank**. With the same forecast, moving teams early helps one group and hurts the other.

![Reactive and staged teams facing the same closures](docs/comparison.png)

## What the evidence shows

| Question | Result | Limitation |
|---|---|---|
| Can a request travel offline? | Three isolated Chromium sessions passed a QR report and returned its receipt. | Camera frames were simulated. Physical trials are pending. |
| Should teams cross early? | In one synthetic scenario, 40 people were reached instead of 17. In the counterexample, 17 instead of 46. | [250 paired trials](docs/benchmark.csv) cover the first scenario’s assumptions. Counts are simulated arrivals. |
| Can we anticipate high flow? | A ridge model reduced mean absolute error from 2,879 to 2,176 ft³/s on 2,922 historical days. | The gauge cannot establish road closures. [Data and errors](docs/river.md) |
| Can hardware forward a report? | ESP32 firmware compiled. Encrypted packets crossed a simulated USB connection. | The physical mesh needs a supervised test. [Field protocol](docs/field.md) |

The optional River watch bulletin checks the public NWS feed for Multnomah County. Unavailable or stale data leaves conditions unknown. A group key protects the optional radio transport. QR codes and stored records are plaintext. This is a training prototype.

## Run locally

With Python 3 installed, run the following from this folder and open [localhost](http://localhost:3030/).

    python -m http.server 3030 --directory public --bind 127.0.0.1

[Build and browser tests](docs/technical.md) · [Experiment notes](docs/briefing.md) · [Trial log](docs/trials.csv) · [Attribution](THIRD-PARTY.txt)

Portland streets © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Daily flow from USGS. OpenAI Codex generated the implementation, tests and demo materials. This independent December 2026 prototype predates the [HackOut! 2027 build window](https://hackout-branchout.devpost.com/rules) and is ineligible for submission.
