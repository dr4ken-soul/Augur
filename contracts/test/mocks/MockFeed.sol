// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

contract MockFeed {
    uint80 public roundId = 7;
    int256 public answer = 2_000_00000000;
    uint256 public startedAt;
    uint256 public updatedAt;
    uint80 public answeredInRound = 7;
    uint8 public decimals = 8;
    address public aggregator = address(0xA11CE);
    string public description = "ETH / USD";

    constructor() { startedAt = block.timestamp; updatedAt = block.timestamp; }
    function setRound(int256 answer_, uint256 updatedAt_, uint80 roundId_) external {
        answer = answer_; updatedAt = updatedAt_; roundId = roundId_; answeredInRound = roundId_;
    }
    function setAggregator(address aggregator_) external { aggregator = aggregator_; }
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80) {
        return (roundId, answer, startedAt, updatedAt, answeredInRound);
    }
}
