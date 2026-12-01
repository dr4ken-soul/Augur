// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

interface IAugurModel {
    function infer(int64[8] calldata features) external pure returns (int256 logit);
}
