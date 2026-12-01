"""Price-only features and deterministic fixed-point arithmetic shared with Solidity."""

from __future__ import annotations

import numpy as np

FEATURE_NAMES = (
    "return_1_pct",
    "return_4_pct",
    "return_12_pct",
    "volatility_12_pct",
    "deviation_12_pct",
    "range_12_pct",
    "drawdown_24_pct",
    "update_gap_days",
)
SCALE = 1_000_000
FEATURE_LIMIT = 20.0
WARMUP_OBSERVATIONS = 24


def extract_features(timestamps, prices, highs, lows, index):
    """Build the exact eight-feature schema used by the on-chain model."""
    if index < WARMUP_OBSERVATIONS:
        raise ValueError("24 prior observations are required")
    timestamps = np.asarray(timestamps, dtype=np.int64)
    prices = np.asarray(prices, dtype=np.float64)
    highs = np.asarray(highs, dtype=np.float64)
    lows = np.asarray(lows, dtype=np.float64)
    if np.any(prices[index - WARMUP_OBSERVATIONS : index + 1] <= 0):
        raise ValueError("prices must be positive")
    one_step_returns = (prices[index - 11 : index + 1] / prices[index - 12 : index] - 1) * 100
    recent_prices = prices[index - 11 : index + 1]
    day_prices = prices[index - 23 : index + 1]
    gap_hours = max(0, int(timestamps[index]) - int(timestamps[index - 1])) / 3600
    features = np.array(
        [
            (prices[index] / prices[index - 1] - 1) * 100,
            (prices[index] / prices[index - 4] - 1) * 100,
            (prices[index] / prices[index - 12] - 1) * 100,
            float(np.std(one_step_returns)),
            (prices[index] / float(np.mean(recent_prices)) - 1) * 100,
            (float(np.max(recent_prices)) / float(np.min(recent_prices)) - 1) * 100,
            (prices[index] / float(np.max(day_prices)) - 1) * 100,
            gap_hours / 24,
        ],
        dtype=np.float64,
    )
    return np.clip(features, -FEATURE_LIMIT, FEATURE_LIMIT)


def time_split(size):
    """Chronological 60/20/20 slices, with no random leakage."""
    train_end = int(size * 0.6)
    validation_end = int(size * 0.8)
    return slice(0, train_end), slice(train_end, validation_end), slice(validation_end, size)


def quantize(values):
    """Convert to signed SCALE integers, rounding ties away from zero."""
    array = np.asarray(values, dtype=np.float64)
    scaled = np.abs(array) * SCALE
    return (np.sign(array) * np.floor(scaled + 0.5)).astype(np.int64)


def fixed_mul(left, right):
    """Multiply two SCALE integers with Solidity-compatible signed rounding."""
    product = int(left) * int(right)
    magnitude = (abs(product) + SCALE // 2) // SCALE
    return -magnitude if product < 0 else magnitude


class FixedPointModel:
    """A tiny feed-forward ReLU network evaluated entirely with Python integers."""

    def __init__(self, weights_input, bias_hidden, weights_output, bias_output):
        self.weights_input = np.asarray(weights_input, dtype=np.int64)
        self.bias_hidden = np.asarray(bias_hidden, dtype=np.int64)
        self.weights_output = np.asarray(weights_output, dtype=np.int64)
        self.bias_output = int(bias_output)
        if self.weights_input.ndim != 2 or self.weights_input.shape[1] != len(FEATURE_NAMES):
            raise ValueError("expected hidden-by-8 input weights")
        hidden = self.weights_input.shape[0]
        if self.bias_hidden.shape != (hidden,) or self.weights_output.shape != (hidden,):
            raise ValueError("inconsistent model dimensions")

    def infer(self, features):
        values = np.asarray(features, dtype=np.int64)
        if values.shape != (len(FEATURE_NAMES),):
            raise ValueError("expected exactly eight quantized features")
        hidden_values = []
        for neuron in range(self.weights_input.shape[0]):
            activation = int(self.bias_hidden[neuron])
            for index in range(len(FEATURE_NAMES)):
                activation += fixed_mul(self.weights_input[neuron, index], values[index])
            hidden_values.append(max(0, activation))
        result = self.bias_output
        for neuron, activation in enumerate(hidden_values):
            result += fixed_mul(self.weights_output[neuron], activation)
        return int(result)
