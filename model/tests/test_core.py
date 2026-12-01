import unittest

import numpy as np

from model.augur_model import (
    FEATURE_NAMES,
    extract_features,
    fixed_mul,
    quantize,
    time_split,
)


class FeatureTests(unittest.TestCase):
    def test_feature_schema_is_price_only_and_bounded(self):
        self.assertEqual(len(FEATURE_NAMES), 8)
        timestamps = np.arange(30, dtype=np.int64) * 3600
        prices = np.linspace(1000, 1100, 30)
        highs = prices * 1.002
        lows = prices * 0.998
        features = extract_features(timestamps, prices, highs, lows, 29)
        self.assertEqual(features.shape, (8,))
        self.assertTrue(np.isfinite(features).all())
        self.assertTrue((np.abs(features) <= 20).all())
        self.assertAlmostEqual(features[-1], 1 / 24, places=6)

    def test_irregular_timestamp_is_an_explicit_feature(self):
        timestamps = np.arange(30, dtype=np.int64) * 3600
        timestamps[-1] += 5 * 3600
        prices = np.linspace(1000, 1100, 30)
        features = extract_features(timestamps, prices, prices, prices, 29)
        self.assertAlmostEqual(features[-1], 6 / 24, places=6)

    def test_features_do_not_require_unavailable_candle_high_low_fields(self):
        timestamps = np.arange(30, dtype=np.int64) * 3600
        prices = np.full(30, 1000.0)
        features = extract_features(timestamps, prices, prices * 1.5, prices * 0.5, 29)
        self.assertEqual(features[5], 0.0)
        self.assertEqual(features[6], 0.0)

    def test_time_split_has_no_overlap(self):
        train, validation, test = time_split(100)
        self.assertEqual((train.stop, validation.start, validation.stop, test.start), (60, 60, 80, 80))
        self.assertEqual(test.stop, 100)


class FixedPointTests(unittest.TestCase):
    def test_quantize_is_deterministic(self):
        values = np.array([0.0000004, 0.0000005, -0.0000005, 1.25])
        np.testing.assert_array_equal(quantize(values), np.array([0, 1, -1, 1_250_000], dtype=np.int64))

    def test_fixed_mul_rounds_away_from_zero_on_ties(self):
        self.assertEqual(fixed_mul(500_000, 1), 1)
        self.assertEqual(fixed_mul(-500_000, 1), -1)
        self.assertEqual(fixed_mul(1_000_000, 1_000_000), 1_000_000)


if __name__ == "__main__":
    unittest.main()
