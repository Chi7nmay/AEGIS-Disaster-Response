# AEGIS · Unified response training

## Run the unified app

Use Node 24 and Python 3. From this directory run the following.

```sh
npm ci
npm ci --prefix portland
npm run build
npm test
npm start
```

Open http://127.0.0.1:3031/ and wait for Offline ready. The included dist folder can also be served directly with `python3 -m http.server 3031 --directory dist --bind 127.0.0.1`. Use HTTPS or localhost for caching and camera permissions. For the browser smoke test use Python Playwright and Chromium at /usr/bin/chromium, then run `python unified_test.py http://127.0.0.1:3031/` while the server is running.

Select a city and a request. Research opens a terrain snapshot including crossing closures. Citizen can send a fictional draft back to the active desk for review. City records and packet formats remain separate. Compare uses a synthetic scenario and river history is specific to Portland. Local expiry releases in Nashik free the unit without creating a late receipt. No physical-device validation is claimed.

The unified integration is AI-written portfolio work by OpenAI Codex. The notes below describe the component archives. Use dist for the combined experience.

Start at [the Nashik desk](public/index.html) for the offline training exercise. Download this branch to run it locally using the steps below. All editions are AI-assisted portfolio work created with OpenAI Codex. Use synthetic data only.

![Nashik response desk](overview.png)

## Explore the code

- [Portland command center](portland/README.md) includes the [research companion](portland/public/research/) and [radio experiment](portland/mesh/). Local device credentials are excluded.
- [Standalone prototype](standalone/README.md) preserves the early Portland build for comparison.
- [Receipt module](relay/README.md) is a separate experiment. Run its tests with `node --test relay/receipt.test.mjs`.
- [Analysis](analysis/) contains the Nashik evaluation scripts. With Python and NetworkX installed, run the following from the archive root in a fresh checkout.

```sh
cd analysis
mkdir -p repo logs
cp ../map.json ../simulation.csv repo/
python analyze.py
python spread.py
```


---

# AEGIS | Nashik response desk

A fictional offline training exercise for school volunteers. A shelter creates a request, a courier carries it between devices, one simulated desk assigns a unit, and a reply travels back. A reply is a historical observation. It cannot verify identity, arrival or present availability.

**AI-assisted portfolio project.** Built by OpenAI Codex on December 30, 2026, outside the published HackOut window. Exclude this implementation, design, data preparation and evidence from a competition entry. No deployment, agency integration or endorsement. All people, sites, units, closures, needs and timings are fictional. Never choose a real route with this exercise or send genuine emergency information.

## Open it

For a quick desktop demo, open public/index.html directly in a modern browser. All assets are embedded. File storage may be restricted. Use the server for repeatable use and offline reload. From this directory with Python 3 installed run

    python -m http.server 3031 --bind 127.0.0.1 --directory public

Visit http://localhost:3031/ . No remote API or account required. For separate physical devices use an authorized HTTPS origin serving the contents of public/ at one version. Browser cameras and offline installation normally require secure contexts. A phone cannot use a computer's localhost. No public host has been provisioned. Allow the page to finish caching independently on each device, disconnect and reload it. Never-cached first visit needs access to the server. Cached availability depends on browser policy, storage and eviction. File mode has no service worker.

## First exercise

1. In the sample scenario select Lotus School. Inspect **Compare** to see that a larger transit unit lacks the medical skill and another medic-capable unit lacks capacity.
2. Assign Medic 01. Under Crossings, close Holkar. Its modeled route changes from 1,405 m to 1,922 m. Close all three crossing groups. The unit remains reserved while blocked. Release it explicitly, or reopen a crossing.
3. Use **Compare allocation** to compare both methods with identical desk state. View synthetic evidence separately. The activity footer exports the local history. Settings can start a new drill after explicit confirmation.
4. The sample data expire after an hour. Start another sample set in Settings to repeat. Never reset without exporting observations you need.

## Three devices

Use a supervised, consented indoor drill. Use one tab per device. Choose **Settings → Empty desk** with the same fresh uppercase drill code on each device. Codes partition exercises but are public. A device should play one role throughout. Never use real names, contacts or coordinates.

* Shelter A creates a request. Withhold its QR and observe Pending.
* Courier B chooses Relay → Courier and scans it. Show Forward request. Desk C chooses Relay → Desk and scans B. Present the same code twice. The second import is refused.
* C selects an eligible unit and uses Reply QR. B imports it via Relay and uses Carry reply. A imports that reply via Relay. Compare all fields and unit against the simulated desk ledger. The local case stays open.
* C releases the unit and returns a newer reply the same way. Present the first reply again to check stale rejection. If no reply arrives, consult the exercise facilitator. There is no automatic synchronization.
* Alternatives include PNG import and text transfer. Retain which method was actually used. Never report these as camera trials.

## Observer mode

A separate adult-approved observer device can log a matched case ID using QR, manual transcription and carrying an intact original paper. Provide identical fictional content, decision aids, roles, indoor distance and device group. Alternate method order, time each run until the origin explains the returned reply, cap at 180 seconds, and keep failures. Use the activity footer or Trials to stop. Review the observer's checks before saving. Trial CSV is a compact observer record. Record device/OS versions, cache state, physical conditions, source truth, field-level errors and consent separately in private study records. No identifying details. A timed run in progress is held in memory. Export after each block. Over-time tasks count as failures. No human observations are included in this distribution.

## Architecture and limitations

* page.html, style.css and app.mjs supply the desk, local history, scanner and observer forms. canvas.mjs renders local street geometry. worker.js caches the document. build.mjs bundles the UI with esbuild and fingerprints the cache. No backend. Use a dedicated origin. Activity retains the last 200 changes. Browser data and exports are plaintext. Use a single authoritative desk. Tab revision checks reduce stale writes without distributed locks. Disk failure, concurrent writes, device loss and forged reports require manual reconciliation. Local reset never clears copies elsewhere.
* engine.mjs uses versioned NASHIK-1 JSON tuples containing drill, UUID, fictional site, need, count, urgency, note, creation, expiry, optional desk event and hops. A prefix holds a 32-bit FNV-1a error check over canonical JSON. It catches accidental changes and provides **no authentication**. The full original fields must match when receiving a reply. A repeated sequence must agree or is flagged as conflicting. Desk events carry sequence, assigned or released state, unit and time. An unseen release cannot be detected. An attacker can fabricate a valid-looking observation or sequence. There is no signing, encryption or sender verification. QR size is bounded at 900 UTF-8 bytes. Limit 140 UTF-16 note units, eight handoffs, one hour, roughly synchronized clocks and 80 local reports. Corrections require human review, with no automated merge or cancellation.
* A* uses straight-line distance and directed road segments, including selected OSM one-way and roundabout tags. This simplified graph omits turn penalties, road suitability, current restrictions, traffic and inundation. Time is distance divided by 400 m/min and rounded up with minimum one minute. Crossings represent three manually grouped fictional failures. Idle units remain at fixed bases. Stage comparison enumerates feasible unit subsets with a three-bit mask. Each assignment is exclusive within a desk. Points are urgency 120/70/40 plus whole minutes waiting capped at 20 minus distance in hundreds of metres capped at 30. They express drill preferences only.
* This standalone build focuses on the training workflow. The old Portland app, quantum experiment, sensor firmware, US forecast model, external notices and lab remain separate. No physical radio, medical advice or live dispatch.

## Verification

Node 24, Python 3.12 and Chromium used. To rebuild from sources run npm ci, npm run build and npm test. The built document works without npm. To reproduce the simulation run

    node simulation.mjs > simulation.csv
    python benchmark_check.py

Seeds 1–100 each produce eight fictional reports with fixed pseudo-random draws. Each set is repeated with all crossings available, Holkar closed, Holkar and Old Agra closed, then all groups closed. Greedy orders by priority and age and chooses nearest feasible. Joint search maximizes the stated score. Both see the same inputs. The 400 paired outputs are correlated. This experiment measures internal choices, with no evidence of real impact. A higher score is expected by construction. Extra assignments in 31 comparisons, more critical assignments in 41 and longer total distance in 61. Regenerate and review the in-app snapshot when changing the model.

Run the server above and install Playwright and Pillow in a Python environment. Set CHROME if Chromium differs from /usr/bin/chromium and URL if the local address differs. Run in an isolated test environment with trusted content only because the browser fixtures disable sandboxing.

    python browser_test.py
    python camera_test.py

The former imports PNGs between isolated offline browser contexts on one computer and uses a throwaway synthetic observer failure. The latter uses synthetic video. No human transfer, camera lens, real power outage, device reboot, independent expert or operational response was validated.

## Sources and rights

Street and river geometry © OpenStreetMap contributors, https://www.openstreetmap.org/copyright . nashik.osm.json and the derived map.json database are distributed under ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/ . Downloaded December 30, 2026 from https://api.openstreetmap.org/api/0.6/map.json?bbox=73.779,20.002,73.802,20.016 . To regenerate the derived graph from that snapshot run python extract.py with Shapely installed. Recheck site indices and crossing way IDs after any data change and change the version before exchanging packets. See THIRD-PARTY.txt for library and font credits. Packaging dependencies, notices and the synthetic camera fixture are adapted from the December AEGIS portfolio prototype. Nashik planning context https://nashik.gov.in/en/document-category/disaster-mgt/ . No official hazard zones or approved shelter locations were used.
