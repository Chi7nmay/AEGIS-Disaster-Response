# Reproducing AEGIS

## Run the frozen application

The source archive includes a ready-to-serve public directory. For local use run `python -m http.server 3031 -d public --bind 127.0.0.1` and open http://localhost:3031/. For remote use, host the contents under one HTTPS path on a dedicated origin. Wait for Offline ready and test a disconnected reload. Choose Training & research for the city exercises. Do not open index.html through file://. For a new build use Node 24 and the checked-in lockfiles.

```sh
npm ci
npm ci --prefix portland
npm run build
npm test
node simulation.mjs > replay.csv
cmp simulation.csv replay.csv
python benchmark_check.py
```

The build needs only frozen JSON models and the existing map assets. Node tests use Web Crypto. The service worker caches the generated bundle, not the Python environment. To verify the browser flows start the local server and run in another shell using trusted fixtures and Chromium at /usr/bin/chromium.

```sh
python -m pip install playwright Pillow
python supply_test.py
python vault_test.py
python demo_test.py
python unified_test.py http://localhost:3031/
python intelligence_test.py
URL=http://localhost:3031/nashik/ python browser_test.py
URL=http://localhost:3031/nashik/ python camera_test.py
```

## Rebuild research inputs and train

Use Bash, curl, Python 3.12, Node 24 and at least 4 GB free disk. Commands assume the repository root. No cloud secrets are required. The raw data directory and Python model binaries are excluded from Git. The delivered research archive also includes fitted Python models and georeferenced masks. Never load joblib files from an untrusted download. Rebuild locally instead.

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r ml/requirements.txt
export OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1
python ml/fetch.py 3 10 16 17 {18..23} {26..33} {36..40} {45..163} {2022..2025}.nc
python ml/fetch.py verify
python ml/stations.py
python ml/forecast.py
python ml/satellite.py
python ml/geo.py
python ml/solver.py
python ml/test_research.py
npm run build
```

If a download fails, pass just that ID to fetch.py or place the original file at data/raw/ID using the formats in [the register](data_sources.md). Files are downloaded to .partial first. The Open-Meteo generation timestamp, archive revisions and STAC metadata can change bytes. Investigate any mismatch before using replacements. Preserve the reference manifest. Run `python ml/fetch.py manifest` only when deliberately creating a new version after review. Do not assume identical scene ordering from a fresh catalog query. Check each ID and time against lines 154–163. For alternate hardware, expect minor floating-point differences. Check the reported metrics against [the model cards](model_cards.md) rather than comparing pickled files byte-for-byte.

## Demonstration

1. Start with the ordinary Nashik desk and click **Judge Quick-Demo**. Close and reopen Holkar. Exit the temporary exercise.
2. Select **Flood intelligence** and choose 16 September 2025. Change the observation day. Compare forecast, later observation and interval. Look at **Models** for test coverage and export the report.
3. Return to 16 September. Choose the SAR layer and open **Exposure**. Explain why low measured recall makes the overlap unreliable. Return to the map. Repeat with surface height, population or facility points. These historical layers never update from live sensors.
4. Under **Constraints**, compare the same requests using greedy and joint search. Mark Medic 01 off shift, optionally enable the historical cost, apply and inspect the changed queue. No unit moves. Only an explicit operator action in Allocation or the desk records assignments.
5. To verify QR handoffs, use separate browser profiles. Follow [key enrollment](security.md). Unplug networking after preload. Resend the last QR after reload, then try importing it twice. Confirm rejection and compare the returned assignment against the one authoritative ledger.
