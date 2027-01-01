# AEGIS · Offline supply handoffs

A school is distributing water during a power outage. Someone walking to the depot can take a request, but how does the school know the depot received it? How does the coordinator recognize a second copy of the same note?

**Supply desk** gives a volunteer, courier and coordinator a shared request ID they can carry between disconnected devices. The receiving desk can return a receipt. Each device keeps its own log and can export it for reconciliation with the group's existing spreadsheet or paper ledger.

Use public site names and ordinary supplies only. A Nashik flood relief center could request litres of water. A community kitchen after an earthquake elsewhere could request meals. Neither needs a map, a configured bridge or a city-specific server. These are examples of potential use. No community adoption or improvement over paper has been measured. See the [pilot plan](docs/pilot.md).

## Try a disconnected handoff

1. Before losing connectivity, open the app on two or three charged devices over HTTPS. Wait for **Offline ready** and check a disconnected reload on each. Agree on one coordinating desk.
2. At the site, enter a public meeting point, item, quantity and unit. Choose **Create request QR**.
3. On a second device choose **Scan or import**. Use **Courier** to save the request and show it again later, or hand it directly to a **Coordinator**. Check the details before saving. A saved QR image or transfer code works if scanning fails.
4. The coordinator acknowledges the request and shows the receipt QR. Carry it back through the same courier or scan directly at the originating site. Rescanning the original request at the same desk checks duplicate handling.
5. **Receipt returned** means someone acknowledged the request. Log actual delivery only after independent confirmation. Export CSV and reconcile by request ID when normal operations resume.

The [supply protocol](src/handoff.mjs) expires requests after 24 hours. Signatures check integrity with a key supplied in the message. Confirm identity independently. Anyone with the QR can read it. There is no automatic sync, responder contact, stock reservation or safe-route guidance. Keep a paper fallback. See [security and retention](docs/security.md).

## Training and research

For a separate simulated exercise open **Training & research**, select Nashik and start **Judge Quick-Demo**. Close Holkar Bridge to compare the modeled routes to Lotus School. The exercise uses fictional records, separate from the supply log. Its maps must never guide evacuation.

Open **Flood intelligence** for the 2025 archive, candidate water layers and model comparisons. See the [engineering report](docs/engineering_report.md), [training guide](docs/training.md) and [data register](docs/data_sources.md).

## What the training benchmark shows

Across **400 paired simulations**, joint search scored higher than nearest-feasible greedy dispatch in **177** cases, tied in **223** and scored lower in **0**.

| Mean per scenario | Greedy | Joint search |
|---|---:|---:|
| Requests assigned | 2.6875 | 2.7650 |
| Critical requests assigned | 1.5450 | 1.6475 |
| Total modeled distance | 3.005 km | 2.889 km |
| Drill score | 234.92 | 248.12 |

Joint search covered an extra request in 31 comparisons and more critical requests in 41. Total distance increased in 61 comparisons. This is a trade-off when prioritizing urgency and coverage.

[The simulator](simulation.mjs) draws eight requests for each seed from 1 through 100. Each set runs with all crossings open, Holkar closed, Holkar and Old Agra closed, then all three crossing groups closed. These are related synthetic comparisons. They measure model choices only.

Greedy processes requests by priority and age, assigning the nearest available unit with enough capacity and the right skills. Joint search uses a bit mask of occupied units to maximize the sum across feasible assignments. Critical, high and routine requests earn 120, 70 and 40 points. Each gains up to 20 waiting minutes in points and loses up to 30 points for distance at one point per 100 metres. The higher score reflects the objective the algorithm optimizes.

## How the Nashik training workflow works

- **Static PWA.** [esbuild](build.mjs) bundles the Nashik desk and map. [The unified build](unify.mjs) assembles both cities and Research. A [service worker](cache.js) stores versioned assets under the deployment path. Use HTTPS or localhost, a modern browser with service workers, and a device with power. Reload once offline to confirm readiness. Clearing site data can erase the cache and drill.
- **Air-gapped relay.** [NASHIK-1](engine.mjs) carries a drill code, request UUID, site, need, headcount, priority, note, creation and expiry times, optional assignment or release event and hop count. Manual QR handoffs work across disconnected phones. PNG and text imports are alternatives. One desk owns the assignment ledger. Replies record what the shelter observed, and a missing release can leave that observation stale.
- **Integrity.** The 900-byte packet uses a 32-bit FNV-1a checksum for accidental corruption. Duplicate, stale, conflicting, expired and wrong-drill packets are rejected. The drill code is public. It cannot authenticate a sender. Messages and browser records are readable. Keep clocks aligned, use one tab per device and finish within one hour.
- **Routing.** [extract.py](extract.py) derives the 1,851-node graph in [map.json](map.json) from [the Nashik OSM snapshot](nashik.osm.json). A* respects directed edges and skips closed crossing groups. Holkar, Old Agra and the south cluster are manually simulated closures. Operations displays unreachable assignments for review. Research can load the active route. Portland uses a separate graph and protocol.

### Run a three-device exercise

Preload each phone and select **Settings → Empty desk** with the same new drill code. Resetting replaces local records. Export first. Disconnect all devices.

1. At the shelter, create a fictional request and show its QR.
2. On the courier device choose **Relay → Courier**, scan and forward the request.
3. At the desk choose **Relay → Desk**, scan and assign a unit. Try importing the same request again to check duplicate rejection.
4. Carry the reply QR back through the courier to the shelter. Compare the observed unit and sequence with the desk. Repeat after a release. A release after expiry frees the unit locally without issuing a late receipt.

## Build and verify

Use Node 24 and Python 3.12 from the repository root.

```sh
npm ci
npm ci --prefix portland
npm run build
npm test
node simulation.mjs > replay.csv
cmp simulation.csv replay.csv
python benchmark_check.py
npm start
```

Open [localhost on port 3031](http://localhost:3031/). The server serves only [public/](public/). In a second terminal with Python Playwright, Pillow and Chromium installed, run the following in an isolated test environment. The browser fixtures expect Chromium at /usr/bin/chromium.

```sh
python supply_test.py
python vault_test.py
python intelligence_test.py
python demo_test.py
python unified_test.py http://localhost:3031/
URL=http://localhost:3031/nashik/ python browser_test.py
URL=http://localhost:3031/nashik/ python camera_test.py
```

The browser tests cover mobile and desktop layouts, expired-release recovery, offline navigation, isolated QR imports and simulated camera frames. See [development history, AI contributions and competition eligibility](PROVENANCE.md).

## Static deployment

For GitHub Pages choose **Settings → Pages → Source → GitHub Actions**. The [workflow](.github/workflows/deploy.yml) builds, tests, checks the benchmark and publishes public/ on pushes to main or complete-source. Allow both branches in the github-pages environment if branch restrictions are enabled. Both target the same site, so the latest successful deployment replaces the previous one. For Vercel use the repository root, build command `npm ci --prefix portland && npm run build` after root dependency installation, and output directory `public`. Relative URLs support a repository subpath.

## Sources and credits

Street and river geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The [source snapshot](https://api.openstreetmap.org/api/0.6/map.json?bbox=73.779,20.002,73.802,20.016) from December 30, 2026 and derived graph are distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Rebuilding the graph requires Shapely and a review of site indices, crossing IDs and packet compatibility. See [library and font licenses](THIRD-PARTY.txt), [Portland credits](portland/THIRD-PARTY.txt) and [Nashik district disaster management resources](https://nashik.gov.in/en/document-category/disaster-mgt/).

## Future roadmap

Run supervised camera-to-camera trials on physical phones and compare handoff errors and completion times with paper. Validate crossing assumptions with local experts. Independently validate the optional signed handoff mode. Real flooding, traffic, road safety and emergency service integration remain outside the simulation.
