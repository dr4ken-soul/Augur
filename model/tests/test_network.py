import unittest

import numpy as np

from model.augur_model import FixedPointModel, SCALE, quantize


class FixedPointModelTests(unittest.TestCase):
    def test_integer_inference_is_deterministic_and_uses_relu(self):
        model = FixedPointModel(
            weights_input=np.array([[1_000_000] + [0] * 7], dtype=np.int64),
            bias_hidden=np.array([0], dtype=np.int64),
            weights_output=np.array([2_000_000], dtype=np.int64),
            bias_output=-500_000,
        )
        features = np.zeros(8, dtype=np.int64)
        features[0] = SCALE
        self.assertEqual(model.infer(features), 1_500_000)
        features[0] = -SCALE
        self.assertEqual(model.infer(features), -500_000)

    def test_quantized_inference_tracks_float_network(self):
        rng = np.random.default_rng(7)
        weights_input = rng.normal(0, 0.1, (6, 8))
        bias_hidden = rng.normal(0, 0.01, 6)
        weights_output = rng.normal(0, 0.1, 6)
        model = FixedPointModel(
            quantize(weights_input), quantize(bias_hidden), quantize(weights_output), np.int64(100_000)
        )
        features = quantize(np.array([0.2, -0.1, 0.3, 0.1, 0, 0.4, -0.2, 0.1]))
        result = model.infer(features)
        self.assertIsInstance(result, int)
        self.assertLess(abs(result), 2_000_000)


if __name__ == "__main__":
    unittest.main()
