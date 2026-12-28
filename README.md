# AEGIS | Offline flood-response drill

A browser-based tabletop exercise for student volunteers practicing how to relay a report during a connectivity outage. All incidents, teams, bridge closures and response times are simulated. No emergency services are contacted. Do not use this for actual navigation, triage or rescue.

## What to review

**The last crossing** asks when a dispatcher should move before the first call. The **Lab** link opens a self-contained [research application](public/research/index.html) alongside the [Portland drill](public/index.html). These are two training scenarios with separate state. The prepositioning experiment uses a synthetic 18-node network. Its results do not describe real Portland outcomes.

![Two simulated strategies at minute 24](docs/comparison.png)

- [29-second demo](docs/AEGIS-demo.mp4) · [Pitch and limitations](docs/briefing.md) · [Portland demo walkthrough](DEMO.md) · [250 paired trials](docs/benchmark.csv)
- [Volunteer radio sketch](firmware/AEGIS_Drill/AEGIS_Drill.ino) · [PlatformIO configuration](firmware/platformio.ini)
- The citizen form matches keywords in English, Hindi and Spanish. Review extracted details. The radio simulation and physical firmware are distinct from the QR protocol. The radio sketch sends short test identifiers, not personal messages, and ships with radio transmission disabled. The ESP32 sketch compiled using PlatformIO. No physical hardware or volunteer field trial has been performed.
- The embedded presentation includes six slides and a WebM export. The statistical comparison, terrain exercise and genetic search are all implemented in the research HTML.

### Reproduce the experiment

Open **Lab → Compare → Likely isolation**. At seed 42, the two policies reach 17 versus 40 simulated people. Choose **Wrong bank** to see the downside, 46 versus 17. The first scenario assumes that every crossing closes before reactive dispatch can begin. This assumption drives much of the effect. Explore the late flood and change demand before drawing conclusions.

The volunteer drill is a potential school preparedness exercise under the HackOut! sustainability category. It still requires field evaluation and professional review before any real-world adoption.

## Run

For navigation between both exercises serve the public directory with its research subfolder. The entire operating map, QR encoder and decoder, fonts, and computation are embedded in public/index.html. Open it directly in a desktop browser for the standalone experience. Camera permissions depend on the platform. Image import and text transfer provide alternatives. Browser storage for local files varies.

For full service-worker and camera functionality serve the public directory on HTTPS or localhost. With Python 3 run the following from the project directory, then open http://localhost:3030/.

    python -m http.server 3030 --directory public --bind 127.0.0.1

Only the public folder is needed on a static web host. Use a separate HTTPS origin or browser profile per independent operator. Tabs in the same browser profile share storage. Avoid concurrent tabs for a single operator. The cloud preview belongs to its owner and may require authentication. For multi-device testing use the standalone copies or a permitted static host. Preload before disconnecting and keep the tabs open. Offline ready indicates a controlling service worker. An external preview gateway, browser storage eviction, private browsing restrictions or clearing site data can affect availability. Reopen the latest build before the drill.

## Operating the drill

- **Operations** shows five invented incidents in Portland, Oregon. Select a report, use its info icon for notes and routes, or select a blue vehicle. Zoom with the controls or scroll, drag to pan, and use the layers button to toggle place labels. The projected map uses building footprints and extruded heights. Heights are partly estimated.
- **Flood controls** cumulatively close five crossings. The selected route updates automatically. These closures are scripted, not water predictions. Units remain at their start until you confirm a simulated pickup. Release an interrupted assignment in the incident details.
- **Relay** carries a full report as QR, PNG or text, without server-side transport. No automatic device discovery or wireless mesh. An SOS includes a random identifier, need, urgency, location label, graph node, group size, note and hop count. Matching identifiers are rejected locally. Only a matching device can record a receipt through the UI. No signatures or encryption. Treat every report and receipt as untrusted. One dispatch desk per exercise is essential because disconnected desks cannot coordinate conflicting assignments. A receipt records a past assignment, not a guarantee of arrival. Revocations and subsequent changes are not synchronized. The eight-hop limit is per direction.
- **Allocation** picks up to three reachable waiting reports by manual urgency and simulated age. For up to nine unit/report pairs, exhaustive enumeration finds the best conflict-free joint assignment. The objective gives 140, 90 or 55 points by urgency and subtracts one point per 100 m, capped at 45. Each duplicate unit or report pair incurs 300 penalty points. Points are exercise rules, not real-world medical or dispatch policy. There is no vehicle capacity model. Assignments represent initial response only.
- **Quantum experiment** compares nearest-first and exact assignment with a one-layer QAOA statevector simulation. It searches 192 angle combinations in the browser, reports valid and optimal probability mass, and displays the most probable valid set. No claim of quantum advantage. Only the classical exact solver drives the batch dispatch.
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

The research test regenerates docs/benchmark.csv and docs/comparison.png. The optional VIDEO environment variable sets the WebM output path. Build the ESP32 sketch separately with `python -m platformio run -d firmware` after installing PlatformIO. The safe defaults disable radio operation.

Keep the local server running for the Python tests. Set CHROME to a Chromium executable if different from /usr/bin/chromium. Set URL to override the local address. The browser tests run in a trusted isolated test environment with synthetic fixtures. The offline test uses three independent browser contexts with networking blocked after installation, transfers PNGs, verifies a return receipt and tests duplicate rejection, closures, allocation and pickup. The camera test injects a synthetic video of a QR screenshot into the Chromium camera pipeline. It is not a physical device trial.

## Street data and modeling assumptions

The packaged portland.json is a derived database from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The bundled file and data preparation scripts are included. Map origin 45.523° N, 122.669° W. Approximate local metric projection. The graph contains 5,745 nodes. A* uses Euclidean edge lengths and a straight-line heuristic. The drill ignores one-way rules, turn restrictions, live traffic, inundation depth and road suitability. Times assume 24 km/h rounded upward to full minutes. No elevation or hydraulic forecasting model.

The data directory contains the optional one-time preparation scripts, using Shapely and NetworkX. Use the provided database for the drill. Upstream OSM data changes over time. Rebuilding requires reviewing current river geometry, remapping seed node IDs, retesting closures and redistributing an identical graph to every participant. See THIRD-PARTY.txt for library and font notices.

This AI-assisted prototype and demo script were generated with OpenAI Codex. Check HackOut! team eligibility, allowed development period, AI assistance and disclosure rules. Record your own design decisions, code contributions and physical trials accurately.
