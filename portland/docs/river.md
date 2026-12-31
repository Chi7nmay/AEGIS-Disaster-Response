# Can yesterday’s flow predict tomorrow’s high water?

The [Portland USGS gauge](https://waterdata.usgs.gov/monitoring-location/14211720/) measures discharge. AEGIS estimates the next daily mean, in cubic feet per second. A day is classified as high flow above or at 102,000 ft³/s, the training period's 95th percentile. This is a statistical threshold. Flood stage, inundation, bridge integrity, casualties and road closures require different observations.

[USGS daily snapshot](../data/portland-flow.csv) contains 13,149 approved daily means for 1990 through 2025, including estimated values marked by the provider. Parameter 00060, statistic 00003. The [model](../flow.json) records the source query, coefficients and example dates.

A ridge regression with alpha 1 fits the preceding four daily values for each target day in 1997–2017. The frozen model is tested chronologically on 2018–2025, using observed history through the preceding day. Each baseline prediction repeats the last observed value. No tuning on the test set. The table counts individual days, which may cluster within one flood event.

| Method | Mean absolute error, ft³/s | High-flow recall | Precision | Missed days | False alarms |
|---|---:|---:|---:|---:|---:|
| Repeat yesterday | 2,879 | 82.7% | 82.7% | 17 | 17 |
| Ridge regression | 2,176 | 89.8% | 87.1% | 10 | 13 |

On February 9, 1996 the measured daily mean reached 420,000 ft³/s. This replay uses a model trained on later years, so it is a retrospective stress test. April 10, 2018 demonstrates a false positive. These examples were selected for teaching. The table covers all 2,922 test days.

Revised gauge observations may differ from information available in real time. The model has no rainfall, upstream reservoir operations, tide, terrain or road sensors. Performance at other gauges and real warning lead time are unknown. The optional NWS request reads public county alerts and has no effect on the model or route. Stale and unavailable feeds show unknown conditions. It cannot notify emergency services.

From the repository root, run the following with Python 3.12. Add --refresh to the training command only to request a new snapshot from USGS.

    python -m pip install scikit-learn==1.8.0
    python data/train.py
    npm run build
