# Model cards and validation results

## Gangapur 1.0

**Target.** Station-specific hourly reservoir stage in metres as recorded at Gangapur Dam, Nashik district, Maharashtra. A historical hindcast given the current reading. It is neither a downstream river forecast nor a street hazard alert.

The original acquisition strings span 3 June 2022 22:00 to 31 December 2025 23:00. Local IST is assumed because the source omits offsets. The source has no supplied quality flag. Of 28,646 readings, three off-hour rows were excluded. No duplicate timestamp was found. A research filter keeps 500–700 m and rejects an absolute consecutive-hour jump over 1 m, dropping 11 more records. This may exclude genuine extremes and can reject the observation after an outlier. The 31,370-hour calendar has 28,632 retained observations and 2,738 missing hours. No gap filling. Use exact timestamp lags, complete rolling windows and observed target only.

**Features.** Current level, 1/3/6/12/24/48-hour lags, trailing means, maxima and rates at 6 and 24 hours, seasonal sine/cosine and 1/3/7-day IMD rainfall totals through calendar day D−3 at the nearest 0.25° cell. The delay avoids future rain. Exact historical publication latency was not available, so this is a retrospective availability assumption. Reanalysis, cross-station values, releases and future weather are excluded. The fitted models learn the difference from current stage. For the six-hour forest, the six-hour change rate contributed 46.4% of impurity reduction, followed by 24-hour change at 8.4%. These are model diagnostics, not causal attribution.

**Split.** Train through Dec 2023. Validation Jan–Aug 2024. Calibration Sep–Dec 2024. Final test calendar 2025. At every boundary the first 48 hours are excluded and the target must remain inside the same period. No random row split. Adjacent forecasts remain correlated. Long rain histories can include antecedent observations. The split does not establish independent flood-event samples. The test is sparse because full windows are required.

| Lead | Train | Validation | Calibration | Test |
|---|---:|---:|---:|---:|
| 6 h | 12,316 | 2,911 | 84 | 1,793 |
| 12 h | 12,299 | 2,910 | 82 | 1,769 |
| 24 h | 12,249 | 2,898 | 81 | 1,720 |

**Test MAE / RMSE in metres** from comparing predictions and recorded targets at identical issue times within each horizon.

| Lead | Persistence | Scaled ridge | Random forest | HistGradientBoosting |
|---|---:|---:|---:|---:|
| 6 h | .01337 / .02573 | .01178 / .02285 | .01113 / .02346 | .01432 / .03157 |
| 12 h | .02314 / .04006 | .01970 / .03652 | .02417 / .04603 | .01689 / .03559 |
| 24 h | .04430 / .07498 | .03331 / .06336 | .04788 / .09308 | .03461 / .06668 |

The forest won on validation MAE at all leads. It beat persistence on test MAE only at six hours, about 2.2 mm lower. The UI suppresses the 12 h and 24 h forest in favor of persistence. No other candidate was promoted based on test scores. This retrospective display rule used the test result, so a new evaluation period is required before claiming performance of the combined policy.

**Uncertainty and high water.** Use the ceiling of 0.9 × (n + 1) ranked absolute calibration error as symmetric radius. For the displayed choices the radii are 0.0166, 0.0360 and 0.0390 m, with empirical coverage of 84.0%, 86.7% and 73.0%. The nominal 90% target is missed. Small samples, seasonal drift and overlapping windows limit interpretation. No verified official warning or danger threshold was available. A diagnostic training 90th percentile near 612.38 m gave zero high targets at 6 h and 12 h, so high-water performance there is unknown. At 24 h the forest missed all nine high hourly targets, with two false positives and high-water MAE 0.387 m. Persistence also missed all nine, with no false positives. These are hourly counts, not independent events. All model metrics and null denominators are in models/forecast.json.

**Runtime.** The saved scikit-learn models include preprocessing for ridge. The versioned JSON stores feature order, trees, calibration results, metrics and 29 complete noon replay inputs from June–September 2025. The browser evaluates the exported trees with Float32 feature comparisons, avoiding an ONNX runtime download. Python and Node outputs were checked at 29 × 3 inputs with 1e−9 absolute tolerance. Offline inference is for the bundled records. Live ingestion and external accuracy remain untested.

## SAR 1.0

A supervised water candidate segmenter trained on real Sen1Floods11 hand labels. Computational scope was a small study rather than all 446 labelled chips. The original split lists were retrieved. For a country-disjoint experiment the first six chip pairs in the provided training CSV for each selected country were regrouped. Ghana, Pakistan, Sri Lanka and Paraguay supplied 24 train chips, USA six validation chips, India six test chips. This is a custom split, not a published benchmark score.

Exclude JRC permanent water, nonfinite pixels and label −1. Clip VV and VH dB to [−55,20]. Features include VV, VH, difference and 5- and 11-pixel neighborhood statistics. Sample at most 3,500 pixels per class per chip, seed 42. Fit a 65-step histogram gradient boosting classifier with at most 15 leaves on 130,380 pixels. This bounded CPU experiment evaluates a transparent per-pixel baseline. A U-Net was not trained. Select the threshold by validation IoU among .25, .4, .5, .65, .8 and .9. Selected .9. Pixel metrics are pooled and spatially correlated.

| Event | Valid pixels | IoU | Dice | Precision | Recall | FPR | FNR |
|---|---:|---:|---:|---:|---:|---:|---:|
| USA validation | 1,550,380 | .4280 | .5994 | .6090 | .5901 | .0141 | .4099 |
| India test | 1,489,848 | .0685 | .1282 | .8128 | .0696 | .0011 | .9304 |

**Failed sensitivity check.** The India event missed 87,903 of 94,479 labelled water pixels. The test event is not a local validation. This model cannot rule out flooding. It identifies possible water at acquisition time and does not forecast future extent.

Nashik inference uses ten Sentinel-1 RTC scenes dated 30 July–28 September 2025. Dates are UTC. Conversion is 10 log10 of linear power before feature extraction. RTC radiometry and resampling differ from the training imagery. The georeferenced masks use 0/1/255 for negative, candidate and nodata. The city overlay additionally excludes mapped OSM water polygons and six-metre stream buffers, a different mask from JRC. No independent Nashik labels were available. No inference of a confirmed flood, passable road or rescue need is justified.
