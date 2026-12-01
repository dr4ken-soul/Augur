// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { AccessControl } from "@openzeppelin/contracts/access/AccessControl.sol";

interface AggregatorProxyInterface {
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80);
    function decimals() external view returns (uint8);
    function aggregator() external view returns (address);
}

/// @notice Explicitly triggered normalising adapter. It never claims Chainlink proxies autonomously emit logs.
contract FeedObservationAdapter is AccessControl {
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");
    bytes32 public constant SIMULATION_ROLE = keccak256("SIMULATION_ROLE");
    uint256 public constant SEQUENCER_GRACE_PERIOD = 3600;
    string public constant MISSING_SEQUENCER_DISCLOSURE =
        "No sequencer feed configured; explicit testnet-only missing-sequencer opt-in is active";

    error InvalidRound();
    error SequencerUnavailable();
    error FutureObservation();
    error StaleRound(uint80 supplied, uint80 previous);

    event Observation(
        bytes32 indexed protocolId,
        uint80 indexed roundId,
        int256 answer,
        uint256 updatedAt,
        uint256 observedAt,
        address feedProxy,
        address aggregator,
        uint8 decimals,
        bool sequencerUp,
        bool simulation,
        bytes32 sourceHash
    );
    event FeedUpgraded(bytes32 indexed protocolId, address previousAggregator, address currentAggregator);
    event ObservationRecorded(bytes32 indexed protocolId, uint80 indexed roundId, bool simulation, address trigger);

    AggregatorProxyInterface public immutable feed;
    AggregatorProxyInterface public immutable sequencerFeed;
    bool public immutable allowMissingSequencer;
    uint256 public observationCount;
    mapping(bytes32 => uint80) public lastRound;
    mapping(bytes32 => address) public lastAggregator;
    uint256 private simulationNonce;

    constructor(
        AggregatorProxyInterface feed_,
        AggregatorProxyInterface sequencerFeed_,
        bool allowMissingSequencer_,
        address admin
    ) {
        feed = feed_;
        sequencerFeed = sequencerFeed_;
        allowMissingSequencer = allowMissingSequencer_;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(OPERATOR_ROLE, admin);
        _grantRole(SIMULATION_ROLE, admin);
    }

    /// @notice Called and funded by an authorised operator. Proxy/aggregator mapping is captured per observation.
    function publishLatest(bytes32 protocolId) external onlyRole(OPERATOR_ROLE) {
        (uint80 roundId, int256 answer, , uint256 updatedAt, uint80 answeredInRound) = feed.latestRoundData();
        if (answer <= 0 || roundId == 0 || updatedAt == 0 || answeredInRound != roundId) revert InvalidRound();
        if (updatedAt > block.timestamp + 5 minutes) revert FutureObservation();
        if (lastRound[protocolId] != 0 && roundId <= lastRound[protocolId]) {
            revert StaleRound(roundId, lastRound[protocolId]);
        }
        bool sequencerUp = _sequencerUp();
        address aggregator = feed.aggregator();
        if (lastAggregator[protocolId] != address(0) && aggregator != lastAggregator[protocolId]) {
            emit FeedUpgraded(protocolId, lastAggregator[protocolId], aggregator);
        }
        lastAggregator[protocolId] = aggregator;
        lastRound[protocolId] = roundId;
        ++observationCount;
        bytes32 sourceHash = keccak256(abi.encodePacked(address(feed), aggregator, roundId, answer, updatedAt));
        emit Observation(
            protocolId,
            roundId,
            answer,
            updatedAt,
            block.timestamp,
            address(feed),
            aggregator,
            feed.decimals(),
            sequencerUp,
            false,
            sourceHash
        );
        emit ObservationRecorded(protocolId, roundId, false, msg.sender);
    }

    /// @notice Controlled test input. It cannot be confused with a verified Chainlink observation.
    function publishSimulation(
        bytes32 protocolId,
        int256 answer,
        uint256 updatedAt,
        uint256 simulatedGapSeconds
    ) external onlyRole(SIMULATION_ROLE) {
        if (answer <= 0 || updatedAt == 0) revert InvalidRound();
        if (updatedAt > block.timestamp + 5 minutes) revert FutureObservation();
        uint80 roundId = uint80(++simulationNonce);
        lastRound[protocolId] = roundId;
        lastAggregator[protocolId] = address(0);
        ++observationCount;
        uint256 observationTime = updatedAt + simulatedGapSeconds;
        if (observationTime > block.timestamp) observationTime = block.timestamp;
        emit Observation(
            protocolId,
            roundId,
            answer,
            updatedAt,
            observationTime,
            address(0),
            address(0),
            8,
            true,
            true,
            keccak256(abi.encodePacked("controlled-simulation", protocolId, roundId, answer, updatedAt))
        );
        emit ObservationRecorded(protocolId, roundId, true, msg.sender);
    }

    function _sequencerUp() internal view returns (bool) {
        if (address(sequencerFeed) == address(0)) {
            if (!allowMissingSequencer) revert SequencerUnavailable();
            return false;
        }
        (, int256 answer, , uint256 updatedAt, ) = sequencerFeed.latestRoundData();
        if (answer != 0 || updatedAt == 0 || block.timestamp < updatedAt + SEQUENCER_GRACE_PERIOD) {
            revert SequencerUnavailable();
        }
        return true;
    }
}
