import unittest, json, subprocess
from pathlib import Path
import pandas as pd, numpy as np, joblib
from forecast import features, split, load_levels, rain, score
from geo import exposure


class Checks(unittest.TestCase):
    def test_clock_and_missing(self):
        y = load_levels()
        r = rain()
        x = features(y, r)
        self.assertTrue(y.index.is_unique and len(y) == 31370)
        self.assertEqual(y.count(), 28632)
        self.assertFalse(x[y.isna()].now.notna().any())
        t = pd.Timestamp("2025-09-16 12:00")
        self.assertEqual(t.tz_localize("Asia/Kolkata").tz_convert("UTC").hour, 6)
        a = y.copy()
        a[a.index > t] = np.nan
        b = r.copy()
        b[b.index > t.normalize() - pd.Timedelta(days=3)] = np.nan
        np.testing.assert_equal(features(a, b).loc[t].values, x.loc[t].values)
        for h in (6, 12, 24):
            parts = list(split(x, y, h))
            for a, b in zip(parts, parts[1:]):
                self.assertLess(a.index.max() + pd.Timedelta(hours=h), b.index.min())

    def test_metrics(self):
        a = np.array([0.0, 1.0, 2.0])
        m = score(a, a, 1.0, 0.2)
        self.assertEqual(m["rmse"], 0)
        self.assertEqual(m["recall"], 1)
        self.assertEqual(exposure(np.array([0, 1]), np.array([2, 3])), 3)

    def test_browser_parity(self):
        c = json.loads(Path("models/forecast.json").read_text())
        v = np.array([r["features"] for r in c["replay"]])
        for h, m in c["models"].items():
            fit = joblib.load("models/gangapur-" + h + ".joblib")[m["selected"]]
            script = """import {predict} from './src/inference.mjs';import f from './models/forecast.json' with {type:'json'};console.log(JSON.stringify(f.replay.map(r=>predict(f.models[process.argv[1]].export,r.features))))"""
            result = json.loads(
                subprocess.check_output(
                    ["node", "--input-type=module", "-e", script, h]
                )
            )
            np.testing.assert_allclose(
                result, v[:, 0] + fit.predict(v), rtol=0, atol=1e-9
            )


if __name__ == "__main__":
    unittest.main()
