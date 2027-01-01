# AEGIS engineering report

The Nashik desk now combines archived water levels, historical satellite scenes and hypothetical dispatch exercises. The original QR relay, service worker, Portland command center, research lab and greedy and joint assignment methods remain available. No live public safety integration is present.

## Evidence and workflow

The [source register](data_sources.md) covers 146 files, 1.73 GB in decimal units. All 146 raw-file hashes matched on verification. The [model cards](model_cards.md) explain target definitions, splits, all forecast error comparisons, calibration, missing values and event-level holdout design. The [training guide](training.md) contains a full demonstration and exact commands. The [architecture](architecture.md) and [relay trust model](security.md) document boundaries and limitations.

**Operational conclusion.** Use this build to demonstrate historical reasoning and communication failure modes. The 6 h Gangapur forest's test MAE was 1.11 cm versus 1.34 cm for persistence. The selected 12 h and 24 h models failed to improve over persistence. Those views show the baseline. High-water samples were too scarce for alert claims, and the forest missed all nine high targets at 24 h. The India satellite holdout had 6.96% recall. Local map candidates and exposure estimates are teaching examples with large unknown errors. Do not use these models to classify real road safety or issue evacuation advice.

## Spatial calculations

The 2.4 × 1.56 km Nashik footprint uses the original local projection and 1,851 road nodes. Copernicus DSM elevation is resampled to 80 × 52. Finite differences divided by pixel spacing give gradients and the slope angle. Relative height subtracts the surface at the nearest mapped water pixel. It is not hydraulically connected height above drainage. Twenty-six OSM facility points or way centroids are plotted with no official availability assertion. Infrastructure and named settlements in the plan lack verified coordinates and are retained as contextual text.

For each of ten scenes, the batch job thresholds SAR candidate water, excludes mapped water and stream buffers, samples road segments at no more than about four metres apart and intersects facility points. Narrow intersections can be missed. The population calculation apportions each 2024 WorldPop source cell to overlapping image cells by horizontal and vertical intersection fractions, then sums over candidate pixels. The display grid is a separate nearest-neighbor preview. In the 16 September 2025 scene, about 513 m² of candidate pixels intersected three road segments. The population overlap was 5.2 modeled residential equivalents out of approximately 49,603 modeled residents in the footprint. Those values are neither verified flood extents nor headcounts. Uniform within-cell allocation, differing observation dates, radar shadows, missing structures and classification error limit interpretation. No statistical exposure interval has been established.

## Verification performed

- Built the unified static release and ran 17 Node tests plus Portland's 90 unit/report/stage combinations and its allocation, relay and transport checks.
- Regenerated all 400 matched dispatch scenarios. Output matched the original CSV byte for byte. Joint search exceeded the greedy score in 177 and tied in 223. CP-SAT matched every joint objective using integer pair weights. Comparing floating solver summaries directly had produced a spurious discrepancy of approximately 1e−13. The corrected comparison sums selected integer weights. See [the comparison rows](../models/assignment.csv).
- Refit both pipelines. Forecast metrics repeated within 1e−10. Satellite score and geography JSON files reproduced byte for byte. Three Python test methods covered hour grids, missing data, temporal perturbations, split separation, metrics, exposure and Python/browser tree parity over 87 forecasts.
- Passed demo_test.py, unified_test.py, intelligence_test.py, browser_test.py and camera_test.py against the preview build. Coverage includes offline reload, expired-release recovery, two city views, dispatch policy, stale imagery, research and citizen drafts, Marathi switching, signed two-profile import, retry and replay refusal, a separate three-profile legacy QR exchange, image imports and synthetic camera frames.
- English, Marathi and Hindi are available for selected primary controls. Long research explanations, values and many prompts remain English. Translation quality has not been independently reviewed. Offline and online status reflects cached availability and local imports, not verified upstream connectivity.

## Remaining work

No live gauges, release feeds, official alerts, independent Nashik flood labels, verified shelters or historical street closures were established. No formal physical-device, accessibility, supervised human or field validation was performed. Replays use available observation dates and fictional requests, never a reconstruction of actual responder decisions. There is one version per model family with method comparisons. There is no model registry, editable request merge or multi-desk consistency. See [provenance](../PROVENANCE.md) before any competition use.
