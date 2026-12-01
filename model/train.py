#!/usr/bin/env python3
"""Download CC0 hourly ETH data, train and evaluate a tiny fixed-point network."""

from __future__ import annotations

import hashlib
import json
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import numpy as np
import pyarrow.parquet as pq

from model.augur_model import FEATURE_NAMES, FixedPointModel, SCALE, extract_features, quantize
from model.scenarios import make_scenario
DATA_DIR = ROOT / "model" / "data"
ARTIFACT_DIR = ROOT / "model" / "artifacts"
CONTRACT_PATH = ROOT / "contracts" / "src" / "AugurModelV1.sol"
DATA_REPOSITORY = "https://github.com/Speirsy11/crypto-dataset"
DATA_COMMIT = "42175e642e1e3c448a065bdcbae2127f90a75ea3"
DATA_LICENSE = "CC0-1.0"
MEDIA_ROOT = f"https://media.githubusercontent.com/media/Speirsy11/crypto-dataset/{DATA_COMMIT}"
MODEL_VERSION = "ethusdt-hourly-ff6-v1"
HIDDEN = 6
EPOCHS = 60
SEED = 20261201


def download_dataset():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    paths = []
    combined_hash = hashlib.sha256()
    for year in range(2020, 2026):
        for month in range(1, 13):
            name = f"ETHUSDT-1h-{year}-{month:02d}.parquet"
            relative = f"data/interval_id=1h/symbol_id=ETHUSDT/year={year}/month={month:02d}/{name}"
            destination = DATA_DIR / name
            expected = DATA_DIR / f"{name}.sha256"
            if not destination.exists():
                url = f"{MEDIA_ROOT}/{relative.replace('=', '%3D')}"
                print(f"Downloading {relative}", flush=True)
                request = urllib.request.Request(url, headers={"User-Agent": "Augur-model-builder/1.0"})
                for attempt in range(3):
                    try:
                        with urllib.request.urlopen(request, timeout=60) as response:
                            payload = response.read()
                        break
                    except Exception:
                        if attempt == 2:
                            raise
                        time.sleep(2**attempt)
                destination.write_bytes(payload)
                expected.write_text(hashlib.sha256(payload).hexdigest() + "\n")
            payload = destination.read_bytes()
            digest = hashlib.sha256(payload).hexdigest()
            if expected.exists() and expected.read_text().strip() != digest:
                raise ValueError(f"dataset hash mismatch: {name}")
            combined_hash.update(digest.encode())
            paths.append(destination)
    return paths, combined_hash.hexdigest()


def load_candles(paths):
    tables = [pq.read_table(path) for path in paths]
    import pyarrow as pa

    table = pa.concat_tables(tables).sort_by("timestamp")
    timestamps = table["timestamp"].to_numpy().astype("datetime64[s]").astype(np.int64)
    prices = table["close"].to_numpy().astype(np.float64)
    highs = table["high"].to_numpy().astype(np.float64)
    lows = table["low"].to_numpy().astype(np.float64)
    valid = np.isfinite(prices) & np.isfinite(highs) & np.isfinite(lows) & (prices > 0) & (lows > 0)
    return timestamps[valid], prices[valid], highs[valid], lows[valid]


def normal_features(timestamps, prices, highs, lows):
    rows = [extract_features(timestamps, prices, highs, lows, index) for index in range(24, len(prices))]
    return np.asarray(rows, dtype=np.float64)


def anomaly_features(timestamps, prices, highs, lows, start, stop, scenario_names, count, seed):
    rng = np.random.default_rng(seed)
    rows = []
    eligible = np.arange(max(24, start + 39), stop)
    if len(eligible) == 0:
        raise ValueError("not enough candles for scenario split")
    for index in range(count):
        end = int(rng.choice(eligible))
        window_start = end - 39
        scenario = scenario_names[index % len(scenario_names)]
        sample = make_scenario(
            scenario,
            timestamps[window_start : end + 1],
            prices[window_start : end + 1],
            highs[window_start : end + 1],
            lows[window_start : end + 1],
            start=24,
            seed=seed + index,
        )
        rows.append(extract_features(sample.timestamps, sample.prices, sample.highs, sample.lows, 39))
    return np.asarray(rows, dtype=np.float64)


def sigmoid(value):
    return 1 / (1 + np.exp(-np.clip(value, -30, 30)))


def train_network(features, labels):
    rng = np.random.default_rng(SEED)
    mean = features.mean(axis=0)
    std = np.maximum(features.std(axis=0), 1e-4)
    x = (features - mean) / std
    y = labels.reshape(-1, 1)
    w1 = rng.normal(0, np.sqrt(2 / len(FEATURE_NAMES)), (HIDDEN, len(FEATURE_NAMES)))
    b1 = np.zeros(HIDDEN)
    w2 = rng.normal(0, np.sqrt(1 / HIDDEN), HIDDEN)
    b2 = np.array(0.0)
    parameters = [w1, b1, w2, b2]
    moments = [np.zeros_like(parameter) for parameter in parameters]
    variances = [np.zeros_like(parameter) for parameter in parameters]
    batch_size = 256
    step = 0
    for epoch in range(EPOCHS):
        order = rng.permutation(len(x))
        for offset in range(0, len(x), batch_size):
            indices = order[offset : offset + batch_size]
            xb = x[indices]
            yb = y[indices]
            hidden_pre = xb @ w1.T + b1
            hidden = np.maximum(hidden_pre, 0)
            logits = hidden @ w2 + b2
            probabilities = sigmoid(logits)
            dlogits = (probabilities - yb.reshape(-1)) / len(xb)
            dw2 = hidden.T @ dlogits
            db2 = dlogits.sum()
            dhidden = np.outer(dlogits, w2) * (hidden_pre > 0)
            dw1 = dhidden.T @ xb
            db1 = dhidden.sum(axis=0)
            gradients = [dw1, db1, dw2, db2]
            step += 1
            for index, (parameter, gradient) in enumerate(zip(parameters, gradients)):
                moments[index] = 0.9 * moments[index] + 0.1 * gradient
                variances[index] = 0.999 * variances[index] + 0.001 * gradient * gradient
                corrected_moment = moments[index] / (1 - 0.9**step)
                corrected_variance = variances[index] / (1 - 0.999**step)
                parameter -= 0.003 * corrected_moment / (np.sqrt(corrected_variance) + 1e-8)
        if (epoch + 1) % 15 == 0:
            predictions = sigmoid(np.maximum(x @ w1.T + b1, 0) @ w2 + b2)
            loss = -np.mean(y.ravel() * np.log(predictions + 1e-8) + (1 - y.ravel()) * np.log(1 - predictions + 1e-8))
            print(f"epoch={epoch + 1} loss={loss:.6f}", flush=True)
    effective_w1 = w1 / std
    effective_b1 = b1 - (w1 * mean / std).sum(axis=1)
    return effective_w1, effective_b1, w2, b2, mean, std


def fixed_model(weights):
    w1, b1, w2, b2, _, _ = weights
    return FixedPointModel(quantize(w1), quantize(b1), quantize(w2), quantize(np.asarray(b2)).item())


def logits_for(model, features):
    quantized = quantize(features)
    return np.array([model.infer(row) for row in quantized], dtype=np.float64) / SCALE


def metrics(labels, scores, threshold):
    predictions = scores >= threshold
    positives = labels == 1
    negatives = ~positives
    true_positives = int(np.sum(predictions & positives))
    false_positives = int(np.sum(predictions & negatives))
    true_negatives = int(np.sum(~predictions & negatives))
    false_negatives = int(np.sum(~predictions & positives))
    return {
        "samples": int(len(labels)),
        "normal_samples": int(negatives.sum()),
        "suspicious_samples": int(positives.sum()),
        "true_positives": true_positives,
        "false_positives": false_positives,
        "true_negatives": true_negatives,
        "false_negatives": false_negatives,
        "false_positive_rate": false_positives / max(1, int(negatives.sum())),
        "miss_rate": false_negatives / max(1, int(positives.sum())),
        "accuracy": (true_positives + true_negatives) / max(1, len(labels)),
        "threshold": float(threshold),
    }


def choose_threshold(labels, scores):
    candidates = np.unique(np.concatenate([scores, np.array([0.0])]))
    best = None
    for threshold in candidates:
        result = metrics(labels, scores, threshold)
        objective = result["false_positive_rate"] + result["miss_rate"]
        candidate = (objective, result["false_positive_rate"], -result["accuracy"], threshold, result)
        if best is None or candidate[:3] < best[:3]:
            best = candidate
    return best[3], best[4]


def solidity_array(values):
    return ", ".join(f"int256({int(value)})" for value in np.asarray(values).reshape(-1))


def export_solidity(model, threshold, destination):
    w1 = model.weights_input.reshape(-1)
    b1 = model.bias_hidden
    w2 = model.weights_output
    source = f"""// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

/// @notice Immutable generated fixed-point feed-forward model. Source: model/artifacts/model-v1.json.
contract AugurModelV1 {{
    int256 public constant SCALE = 1_000_000;
    int256 public constant RECOMMENDED_THRESHOLD = {int(round(threshold * SCALE))};
    string public constant MODEL_VERSION = "{MODEL_VERSION}";
    string public constant FEATURE_SCHEMA = "return_1_pct,return_4_pct,return_12_pct,volatility_12_pct,deviation_12_pct,range_12_pct,drawdown_24_pct,update_gap_days";
    string public constant TRAINING_PROVENANCE = "Speirsy11/crypto-dataset CC0 hourly ETHUSDT 2020-2025; controlled scenarios separate";

    function _mul(int256 left, int256 right) private pure returns (int256) {{
        int256 product = left * right;
        if (product < 0) return -((-product + SCALE / 2) / SCALE);
        return (product + SCALE / 2) / SCALE;
    }}

    function infer(int64[8] calldata features) external pure returns (int256) {{
        int256[48] memory w1 = [{solidity_array(w1)}];
        int256[6] memory b1 = [{solidity_array(b1)}];
        int256[6] memory w2 = [{solidity_array(w2)}];
        int256[6] memory hidden;
        for (uint256 neuron = 0; neuron < 6; ++neuron) {{
            int256 activation = b1[neuron];
            for (uint256 index = 0; index < 8; ++index) {{
                activation += _mul(w1[neuron * 8 + index], int256(features[index]));
            }}
            hidden[neuron] = activation > 0 ? activation : int256(0);
        }}
        int256 result = {model.bias_output};
        for (uint256 neuron = 0; neuron < 6; ++neuron) {{
            result += _mul(w2[neuron], hidden[neuron]);
        }}
        return result;
    }}
}}
"""
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(source)


def export_parity_test(artifact, destination):
    checks = []
    for vector in artifact["parity_vectors"]:
        values = ", ".join(f"int64({value})" for value in vector["features"])
        checks.append(f"        _check([{values}], {vector['expected_logit']});")
    source = f'''// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {{ Test }} from "forge-std/Test.sol";
import {{ AugurModelV1 }} from "../src/AugurModelV1.sol";

/// @notice Vectors generated directly from model/artifacts/model-v1.json.
contract ModelParityTest is Test {{
    AugurModelV1 model;
    function setUp() public {{ model = new AugurModelV1(); }}
    function _check(int64[8] memory features, int256 expected) internal view {{
        assertEq(model.infer(features), expected);
    }}
    function testOffChainOnChainParityVectors() public view {{
{chr(10).join(checks)}
    }}
    function testFuzzInferenceIsBounded(int256 value) public view {{
        value = bound(value, -20_000_000, 20_000_000);
        int64[8] memory features;
        for (uint256 index = 0; index < 8; ++index) features[index] = int64(value);
        int256 result = model.infer(features);
        assertTrue(result < type(int256).max);
        assertTrue(result > type(int256).min);
    }}
}}
'''
    destination.write_text(source)


def main():
    paths, dataset_hash = download_dataset()
    timestamps, prices, highs, lows = load_candles(paths)
    normal = normal_features(timestamps, prices, highs, lows)
    print(f"real_hourly_normal_windows={len(normal)}")
    train_end = int(len(normal) * 0.6)
    validation_end = int(len(normal) * 0.8)
    split_bounds = [(0, train_end), (train_end, validation_end), (validation_end, len(normal))]
    normal_train = normal[:train_end:6]
    normal_validation = normal[train_end:validation_end:6]
    normal_test = normal[validation_end::6]
    anomaly_train = anomaly_features(timestamps, prices, highs, lows, 24, train_end, ("sudden_spike", "flash_crash", "slow_drift"), len(normal_train), SEED + 1)
    anomaly_validation = anomaly_features(timestamps, prices, highs, lows, train_end, validation_end, ("stale_jump",), len(normal_validation), SEED + 2)
    anomaly_test = anomaly_features(timestamps, prices, highs, lows, validation_end, len(prices) - 24, ("whipsaw", "noisy_depeg"), len(normal_test), SEED + 3)
    train_x = np.concatenate([normal_train, anomaly_train])
    train_y = np.concatenate([np.zeros(len(normal_train), dtype=np.int64), np.ones(len(anomaly_train), dtype=np.int64)])
    weights = train_network(train_x, train_y)
    model = fixed_model(weights)
    validation_x = np.concatenate([normal_validation, anomaly_validation])
    validation_y = np.concatenate([np.zeros(len(normal_validation), dtype=np.int64), np.ones(len(anomaly_validation), dtype=np.int64)])
    test_x = np.concatenate([normal_test, anomaly_test])
    test_y = np.concatenate([np.zeros(len(normal_test), dtype=np.int64), np.ones(len(anomaly_test), dtype=np.int64)])
    validation_scores = logits_for(model, validation_x)
    test_scores = logits_for(model, test_x)
    threshold, validation_metrics = choose_threshold(validation_y, validation_scores)
    test_metrics = metrics(test_y, test_scores, threshold)
    baseline_validation_scores = np.abs(validation_x[:, 0])
    baseline_threshold, baseline_validation = choose_threshold(validation_y, baseline_validation_scores)
    baseline_test = metrics(test_y, np.abs(test_x[:, 0]), baseline_threshold)
    print(f"selected_threshold={threshold:.6f}")
    print(f"validation={json.dumps(validation_metrics, sort_keys=True)}")
    print(f"test={json.dumps(test_metrics, sort_keys=True)}")
    print(f"baseline_test={json.dumps(baseline_test, sort_keys=True)}")
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    provenance = {
        "dataset_repository": DATA_REPOSITORY,
        "dataset_commit": DATA_COMMIT,
        "dataset_license": DATA_LICENSE,
        "upstream_source": "Binance public 1-minute market data aggregated to hourly by the dataset publisher",
        "coverage": "ETHUSDT hourly candles, complete UTC months 2020-01 through 2025-12",
        "combined_sha256": dataset_hash,
        "files": len(paths),
        "normal_windows": len(normal),
        "split": "chronological 60/20/20; every sixth normal window used for evaluation/training balance",
        "train_scenarios": ["sudden_spike", "flash_crash", "slow_drift"],
        "validation_scenarios": ["stale_jump"],
        "test_scenarios": ["whipsaw", "noisy_depeg"],
        "real_incident_results": {"status": "unavailable", "reason": "No substantiated labelled real-incident dataset was used."},
        "limitations": "Controlled scenarios are not real oracle incidents. Exchange candles are not Chainlink event cadence. Metrics do not establish live prevention effectiveness.",
    }
    artifact = {
        "model_version": MODEL_VERSION,
        "architecture": "8 inputs, 6 ReLU hidden units, 1 logit output",
        "fixed_point_scale": SCALE,
        "feature_names": FEATURE_NAMES,
        "feature_limit": 20,
        "weights_input": model.weights_input.tolist(),
        "bias_hidden": model.bias_hidden.tolist(),
        "weights_output": model.weights_output.tolist(),
        "bias_output": model.bias_output,
        "recommended_threshold": int(round(threshold * SCALE)),
        "normalization_mean_during_training": weights[4].tolist(),
        "normalization_std_during_training": weights[5].tolist(),
        "validation": validation_metrics,
        "test": test_metrics,
        "baseline": {"feature": "absolute return_1_pct", "validation": baseline_validation, "test": baseline_test},
        "provenance": provenance,
        "parity_vectors": [{"features": quantize(row).tolist(), "expected_logit": model.infer(quantize(row))} for row in test_x[:8]],
    }
    (ARTIFACT_DIR / "model-v1.json").write_text(json.dumps(artifact, indent=2) + "\n")
    (ARTIFACT_DIR / "evaluation.json").write_text(json.dumps({"validation": validation_metrics, "test": test_metrics, "baseline": artifact["baseline"], "real_incident_results": provenance["real_incident_results"], "limitations": provenance["limitations"]}, indent=2) + "\n")
    (ARTIFACT_DIR / "training-provenance.json").write_text(json.dumps(provenance, indent=2) + "\n")
    export_solidity(model, threshold, CONTRACT_PATH)
    export_parity_test(artifact, ROOT / "contracts" / "test" / "ModelParity.t.sol")
    print(f"wrote {ARTIFACT_DIR / 'model-v1.json'}")
    print(f"wrote {CONTRACT_PATH}")


if __name__ == "__main__":
    main()
