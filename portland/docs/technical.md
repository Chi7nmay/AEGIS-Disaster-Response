# Engineering notes

The lab shares active route snapshots and citizen drafts with Operations. Compare uses an independent synthetic district. Serve the entire public directory.

### Reproduce the experiment

Open **Lab → Compare → Likely isolation**. At seed 42, the two policies reach 17 versus 40 simulated people. Choose **Wrong bank** to see the downside, 46 versus 17. The first scenario assumes that every crossing closes before reactive dispatch can begin. This assumption drives much of the effect. Explore the late flood and change demand before drawing conclusions.


## Run

For navigation between both exercises serve the public directory with its research subfolder. The entire operating map, QR encoder and decoder, fonts, and computation are embedded in public/index.html. Open it directly in a desktop browser for the standalone experience. Camera permissions depend on the platform. Image import and text transfer provide alternatives. Browser storage for local files varies.

For full service-worker and camera functionality serve the public directory on HTTPS or localhost. With Python 3 run the following from the project directory, then open http://localhost:3030/.

    python -m http.server 3030 --directory public --bind 127.0.0.1

Only the public folder is needed on a static web host. Use a separate HTTPS origin or browser profile per independent operator. Tabs in the same browser profile share storage. Avoid concurrent tabs for a single operator. The cloud preview belongs to its owner and may require authentication. For multi-device testing use the standalone copies or a permitted static host. Preload before disconnecting and keep the tabs open. Offline ready indicates a controlling service worker. An external preview gateway, browser storage eviction, private browsing restrictions or clearing site data can affect availability. Reopen the latest build before the drill.

## Operating the drill

- **Operations** shows five invented incidents in Portland, Oregon. Select a report, use its info icon for notes and routes, or select a blue vehicle. Zoom with the controls or scroll, drag to pan, and use the layers button to toggle place labels. The projected map uses building footprints and extruded heights. Heights are partly estimated.
- **Flood controls** cumulatively close five crossings. The selected route updates automatically. These closures are scripted, not water predictions. Units remain at their start until you confirm a simulated pickup. Release an interrupted assignment in the incident details.
- **Relay** carries a full report as QR, PNG or text, without server-side transport. The optional ESP32 transport is described in [the field guide](field.md). An SOS includes a random identifier, need, urgency, location label, graph node, group size, note and hop count. Matching identifiers are rejected locally. Only a matching device can record a receipt through the UI. QR and text have no signatures or encryption. Treat every report and receipt as untrusted. One dispatch desk per exercise is essential because disconnected desks cannot coordinate conflicting assignments. A receipt records a past assignment, not a guarantee of arrival. Revocations and subsequent changes are not synchronized. The eight-hop limit is per direction.
- **Allocation** picks up to three reachable waiting reports by manual urgency and simulated age. For up to nine unit/report pairs, exhaustive enumeration finds the best conflict-free joint assignment. The objective gives 140, 90 or 55 points by urgency and subtracts one point per 100 m, capped at 45. Each duplicate unit or report pair incurs 300 penalty points. Points are exercise rules, not real-world medical or dispatch policy. There is no vehicle capacity model. Assignments represent initial response only.
- **Drill guide** lets you download a JSON snapshot including fictional reports, notes, closure state and routes. Reset clears the active local exercise. Downloaded files and copies on other devices are separate.

## Build and verify

Use Node 22.12 or later and Python 3.12. The packaged front end is already built.

    npm ci
    npm run build
    npm test
    python -m pip install playwright pillow
    python offline_test.py
    python camera_test.py
    python research_test.py
    python integration_test.py

The research test regenerates docs/benchmark.csv and docs/comparison.png. The optional VIDEO environment variable sets the WebM output path. Build the ESP32 sketch separately with `python -m platformio run -d firmware` after installing PlatformIO. The safe defaults disable radio operation.

Keep the local server running for the Python tests. Set CHROME to a Chromium executable if different from /usr/bin/chromium. Set URL to override the local address. The browser tests run in a trusted isolated test environment with synthetic fixtures. The offline test uses three independent browser contexts with networking blocked after installation, transfers PNGs, verifies a return receipt and tests duplicate rejection, closures, allocation and pickup. The camera test injects a synthetic video of a QR screenshot into the Chromium camera pipeline. It is not a physical device trial.

## Street data and modeling assumptions

The packaged portland.json is a derived database from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The bundled file and data preparation scripts are included. Map origin 45.523° N, 122.669° W. Approximate local metric projection. The graph contains 5,745 nodes. A* uses Euclidean edge lengths and a straight-line heuristic. The drill ignores one-way rules, turn restrictions, live traffic, inundation depth and road suitability. Times assume 24 km/h rounded upward to full minutes. No elevation or hydraulic forecasting model.

The data directory contains the optional one-time preparation scripts, using Shapely and NetworkX. Use the provided database for the drill. Upstream OSM data changes over time. Rebuilding requires reviewing current river geometry, remapping seed node IDs, retesting closures and redistributing an identical graph to every participant. See THIRD-PARTY.txt for library and font notices.
