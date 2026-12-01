"""Clearly labelled controlled oracle-anomaly scenarios, never represented as real incidents."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

SCENARIO_NAMES = (
    "sudden_spike",
    "flash_crash",
    "slow_drift",
    "stale_jump",
    "whipsaw",
    "noisy_depeg",
)


@dataclass
class ScenarioSample:
    scenario: str
    label: int
    timestamps: np.ndarray
    prices: np.ndarray
    highs: np.ndarray
    lows: np.ndarray


def make_scenario(name, timestamps, prices, highs, lows, start, seed=0):
    if name not in SCENARIO_NAMES:
        raise ValueError(f"unknown scenario: {name}")
    rng = np.random.default_rng(seed)
    timestamps = np.asarray(timestamps, dtype=np.int64).copy()
    base = np.asarray(prices, dtype=np.float64).copy()
    highs = np.asarray(highs, dtype=np.float64).copy()
    lows = np.asarray(lows, dtype=np.float64).copy()
    factors = np.ones(len(base), dtype=np.float64)
    affected = np.arange(start, len(base))
    if affected.size == 0:
        raise ValueError("scenario start is outside the sample")
    if name == "sudden_spike":
        factors[-1] = 1.09
    elif name == "flash_crash":
        factors[-1] = 0.88
    elif name == "slow_drift":
        count = min(8, len(affected))
        factors[-count:] = np.linspace(1.0, 1.025, count)
    elif name == "stale_jump":
        count = min(8, len(affected))
        base[-count:-1] = base[start - 1]
        highs[-count:-1] = highs[start - 1]
        lows[-count:-1] = lows[start - 1]
        timestamps[-1] += 6 * 3600
        factors[-1] = 1.10
    elif name == "whipsaw":
        pattern = np.array([1.03, 0.94, 1.05, 0.96, 1.04, 0.90])
        count = min(len(pattern), len(affected))
        factors[-count:] = pattern[-count:]
    elif name == "noisy_depeg":
        count = min(8, len(affected))
        factors[-count:] = 1 + rng.normal(0, 0.018, count)
        factors[-1] = 0.86
    prices = base * factors
    scenario_highs = np.maximum(highs * factors, prices)
    scenario_lows = np.minimum(lows * factors, prices)
    return ScenarioSample(name, 1, timestamps, prices, scenario_highs, scenario_lows)
