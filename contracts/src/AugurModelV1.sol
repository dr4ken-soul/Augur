// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

/// @notice Immutable generated fixed-point feed-forward model. Source: model/artifacts/model-v1.json.
contract AugurModelV1 {
    int256 public constant SCALE = 1_000_000;
    int256 public constant RECOMMENDED_THRESHOLD = -420937;
    string public constant MODEL_VERSION = "ethusdt-hourly-ff6-v1";
    string public constant FEATURE_SCHEMA = "return_1_pct,return_4_pct,return_12_pct,volatility_12_pct,deviation_12_pct,range_12_pct,drawdown_24_pct,update_gap_days";
    string public constant TRAINING_PROVENANCE = "Speirsy11/crypto-dataset CC0 hourly ETHUSDT 2020-2025; controlled scenarios separate";

    function _mul(int256 left, int256 right) private pure returns (int256) {
        int256 product = left * right;
        if (product < 0) return -((-product + SCALE / 2) / SCALE);
        return (product + SCALE / 2) / SCALE;
    }

    function infer(int64[8] calldata features) external pure returns (int256) {
        int256[48] memory w1 = [int256(-12139), int256(120201), int256(163842), int256(13695), int256(-235332), int256(112173), int256(89022), int256(-784722485), int256(47400), int256(-6195), int256(-57514), int256(1258247), int256(-19038), int256(14969), int256(175252), int256(-29170756), int256(264379), int256(-1742), int256(-27171), int256(-877393), int256(201178), int256(128496), int256(103946), int256(-24697667), int256(164038), int256(56234), int256(-145972), int256(-327464), int256(-196413), int256(-102450), int256(-85382), int256(-52977930), int256(-91868), int256(-251935), int256(-153177), int256(248114), int256(-242728), int256(-60407), int256(13664), int256(-570910048), int256(289404), int256(-150204), int256(-83290), int256(-214352), int256(-371174), int256(-244932), int256(31838), int256(-7624009)];
        int256[6] memory b1 = [int256(32933313), int256(-354818), int256(1500402), int256(2956983), int256(23869337), int256(1916153)];
        int256[6] memory w2 = [int256(-780336), int256(318083), int256(1915349), int256(-1248536), int256(806684), int256(-1610506)];
        int256[6] memory hidden;
        for (uint256 neuron = 0; neuron < 6; ++neuron) {
            int256 activation = b1[neuron];
            for (uint256 index = 0; index < 8; ++index) {
                activation += _mul(w1[neuron * 8 + index], int256(features[index]));
            }
            hidden[neuron] = activation > 0 ? activation : int256(0);
        }
        int256 result = -420937;
        for (uint256 neuron = 0; neuron < 6; ++neuron) {
            result += _mul(w2[neuron], hidden[neuron]);
        }
        return result;
    }
}
