import unittest

import numpy as np

from model.scenarios import SCENARIO_NAMES, make_scenario


class ScenarioTests(unittest.TestCase):
    def test_scenarios_are_deterministic_and_explicitly_labelled(self):
        timestamps = np.arange(40, dtype=np.int64) * 3600
        prices = np.full(40, 2000.0)
        kwargs = dict(timestamps=timestamps, prices=prices, highs=prices, lows=prices, start=24, seed=11)
        first = make_scenario("flash_crash", **kwargs)
        second = make_scenario("flash_crash", **kwargs)
        np.testing.assert_array_equal(first.prices, second.prices)
        self.assertEqual(first.label, 1)
        self.assertEqual(first.scenario, "flash_crash")
        self.assertNotEqual(float(first.prices[-1]), 2000.0)

    def test_scenario_registry_supports_disjoint_train_validation_test(self):
        self.assertGreaterEqual(len(SCENARIO_NAMES), 6)
        self.assertEqual(len(set(SCENARIO_NAMES)), len(SCENARIO_NAMES))


if __name__ == "__main__":
    unittest.main()
