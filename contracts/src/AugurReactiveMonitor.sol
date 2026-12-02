// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { AccessControl } from "@openzeppelin/contracts/access/AccessControl.sol";
import { IReactive } from "@reactive/src/interfaces/IReactive.sol";
import { ISystemContract } from "@reactive/src/interfaces/ISystemContract.sol";
import { AbstractReactive } from "@reactive/src/base/AbstractReactive.sol";
import { IAugurModel } from "./IAugurModel.sol";

/// @notice System-authenticated Omni monitor with bounded history and real fixed-point model inference.
contract AugurReactiveMonitor is AbstractReactive, AccessControl {
    enum StalePolicy { CONTINUE_AND_ALERT, REQUEST_PAUSE }

    struct ProtocolConfig {
        address model;
        int256 threshold;
        StalePolicy stalePolicy;
        uint64 maxStaleSeconds;
        uint8 maxRetries;
        uint64 callbackTtlSeconds;
        address callbackRecipient;
        bool active;
    }
    struct ObservationPoint { int256 price; uint64 timestamp; }

    bytes32 public constant CONFIG_ADMIN_ROLE = keccak256("CONFIG_ADMIN_ROLE");
    uint256 public constant OBSERVATION_TOPIC_0 = uint256(keccak256(
        "Observation(bytes32,uint80,int256,uint256,uint256,address,address,uint8,bool,bool,bytes32)"
    ));
    uint256 public constant PAUSE_CONFIRMED_TOPIC_0 = uint256(keccak256(
        "PauseConfirmed(bytes32,bytes32,uint64,bool)"
    ));
    uint256 public constant RESUME_CONFIRMED_TOPIC_0 = uint256(keccak256(
        "ResumeConfirmed(bytes32,uint64,uint64)"
    ));
    int256 public constant SCALE = 1_000_000;
    int256 public constant FEATURE_LIMIT = 20_000_000;
    uint256 public constant HISTORY_SIZE = 25;

    error InvalidConfiguration();
    error RetryLimit(uint8 maximum);
    error NoPendingIncident();
    error InvalidAnswer();

    event ObservationAccepted(
        bytes32 indexed protocolId,
        uint80 indexed roundId,
        uint256 txHash,
        bool simulation
    );
    event Warmup(bytes32 indexed protocolId, uint256 observations, uint256 required);
    event SafetyAlert(bytes32 indexed protocolId, uint80 indexed roundId, string reason, StalePolicy policy);
    event Assessment(
        bytes32 indexed protocolId,
        uint80 indexed roundId,
        address model,
        int256 logit,
        int256 threshold,
        bool simulation
    );
    event ModelUnavailable(bytes32 indexed protocolId, address model);
    event ActionRequested(
        bytes32 indexed protocolId,
        bytes32 indexed requestId,
        uint80 indexed roundId,
        uint64 episode,
        uint8 attempt,
        uint64 expiry,
        int256 logit,
        bool inferred,
        uint8 reason,
        address model,
        int256 threshold,
        uint256 originTxHash
    );
    event RequestSuppressed(bytes32 indexed protocolId, uint64 episode, string reason);
    event PauseObserved(bytes32 indexed protocolId, bytes32 indexed requestId, uint64 episode);
    event ResumeObserved(bytes32 indexed protocolId, uint64 episode);
    event ProtocolConfigured(bytes32 indexed protocolId, address model, int256 threshold, bool active);
    event LogIgnored(bytes32 indexed protocolId, string reason);

    uint256 public immutable originChainId;
    address public immutable originAdapter;
    address public immutable evidenceVault;
    uint64 public immutable callbackGasLimit;
    mapping(bytes32 => ProtocolConfig) public protocols;
    mapping(bytes32 => mapping(uint256 => ObservationPoint)) private history;
    mapping(bytes32 => uint256) public observationCount;
    mapping(bytes32 => uint256) private historyHead;
    mapping(bytes32 => uint80) public lastRound;
    mapping(bytes32 => uint256) public lastUpdatedAt;
    mapping(bytes32 => uint256) public lastOriginTxHash;
    mapping(bytes32 => uint256) public lastOriginLogIndex;
    mapping(bytes32 => bool) public staleAlert;
    mapping(bytes32 => bool) public incidentPending;
    mapping(bytes32 => bool) public incidentPaused;
    mapping(bytes32 => uint8) public incidentAttempt;
    mapping(bytes32 => uint64) public incidentEpisode;
    mapping(bytes32 => bytes32) public activeRequestId;
    mapping(bytes32 => uint8) public lastRequestReason;
    mapping(bytes32 => uint80) public incidentRound;
    mapping(bytes32 => uint256) public incidentOriginTxHash;

    constructor(
        uint256 originChainId_,
        address originAdapter_,
        address evidenceVault_,
        uint64 callbackGasLimit_,
        address admin
    ) payable {
        if (originAdapter_ == address(0) || evidenceVault_ == address(0) || callbackGasLimit_ < 100_000) {
            revert InvalidConfiguration();
        }
        originChainId = originChainId_;
        originAdapter = originAdapter_;
        evidenceVault = evidenceVault_;
        callbackGasLimit = callbackGasLimit_;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(CONFIG_ADMIN_ROLE, admin);
        SYSTEM.subscribe(originChainId_, originAdapter_, OBSERVATION_TOPIC_0, REACTIVE_IGNORE, REACTIVE_IGNORE, REACTIVE_IGNORE);
        SYSTEM.subscribe(originChainId_, evidenceVault_, PAUSE_CONFIRMED_TOPIC_0, REACTIVE_IGNORE, REACTIVE_IGNORE, REACTIVE_IGNORE);
        SYSTEM.subscribe(originChainId_, evidenceVault_, RESUME_CONFIRMED_TOPIC_0, REACTIVE_IGNORE, REACTIVE_IGNORE, REACTIVE_IGNORE);
    }

    function configureProtocol(
        bytes32 protocolId,
        address model,
        int256 threshold,
        StalePolicy stalePolicy,
        uint64 maxStaleSeconds,
        uint8 maxRetries,
        uint64 callbackTtlSeconds,
        address callbackRecipient,
        bool active
    ) external onlyRole(CONFIG_ADMIN_ROLE) {
        if (
            protocolId == bytes32(0) || model == address(0) || model.code.length == 0 ||
            maxStaleSeconds == 0 || maxRetries > 10 || callbackTtlSeconds < 5 minutes ||
            callbackTtlSeconds > 30 days || (active && callbackRecipient == address(0))
        ) revert InvalidConfiguration();
        protocols[protocolId] = ProtocolConfig(
            model,
            threshold,
            stalePolicy,
            maxStaleSeconds,
            maxRetries,
            callbackTtlSeconds,
            callbackRecipient,
            active
        );
        emit ProtocolConfigured(protocolId, model, threshold, active);
    }

    function react(LogRecord calldata log_) external onlySystem {
        if (log_.topic0 == OBSERVATION_TOPIC_0 && log_.opCode == 3) {
            if (log_.chainId == originChainId && log_.contractAddress == originAdapter) {
                _handleObservation(log_);
            }
            return;
        }
        if (log_.chainId != originChainId || log_.contractAddress != evidenceVault) return;
        bytes32 protocolId = bytes32(log_.topic1);
        if (log_.topic0 == PAUSE_CONFIRMED_TOPIC_0 && log_.opCode == 3) {
            (uint64 episode, ) = abi.decode(log_.data, (uint64, bool));
            if (incidentEpisode[protocolId] == episode && incidentPending[protocolId]) {
                incidentPaused[protocolId] = true;
                emit PauseObserved(protocolId, bytes32(log_.topic2), episode);
            }
        } else if (log_.topic0 == RESUME_CONFIRMED_TOPIC_0 && log_.opCode == 2) {
            (uint64 episode, ) = abi.decode(log_.data, (uint64, uint64));
            if (incidentEpisode[protocolId] == episode) {
                incidentPaused[protocolId] = false;
                incidentPending[protocolId] = false;
                incidentAttempt[protocolId] = 0;
                activeRequestId[protocolId] = bytes32(0);
                staleAlert[protocolId] = false;
                emit ResumeObserved(protocolId, episode);
            }
        }
    }

    function _handleObservation(LogRecord calldata log_) internal {
        bytes32 protocolId = bytes32(log_.topic1);
        ProtocolConfig memory config = protocols[protocolId];
        if (!config.active) {
            emit LogIgnored(protocolId, "protocol is not configured and opted in");
            return;
        }
        if (log_.txHash == lastOriginTxHash[protocolId] && log_.logIndex == lastOriginLogIndex[protocolId]) {
            emit LogIgnored(protocolId, "duplicate origin log");
            return;
        }
        uint80 roundId = uint80(log_.topic2);
        (
            int256 answer,
            uint256 updatedAt,
            uint256 observedAt,
            ,
            ,
            ,
            bool sequencerUp,
            bool simulation,
        ) = abi.decode(log_.data, (int256, uint256, uint256, address, address, uint8, bool, bool, bytes32));
        if (roundId <= lastRound[protocolId] || updatedAt < lastUpdatedAt[protocolId]) {
            emit LogIgnored(protocolId, "out-of-order round or timestamp");
            return;
        }
        lastOriginTxHash[protocolId] = log_.txHash;
        lastOriginLogIndex[protocolId] = log_.logIndex;
        lastRound[protocolId] = roundId;
        lastUpdatedAt[protocolId] = updatedAt;
        if (answer <= 0 || answer > type(int64).max || updatedAt == 0 || observedAt < updatedAt) {
            emit LogIgnored(protocolId, "invalid answer or timestamp");
            return;
        }
        bool stale = observedAt - updatedAt > config.maxStaleSeconds;
        if (stale || !sequencerUp) {
            staleAlert[protocolId] = true;
            string memory reason = stale ? "stale source" : "sequencer unavailable";
            emit SafetyAlert(protocolId, roundId, reason, config.stalePolicy);
            if (config.stalePolicy == StalePolicy.REQUEST_PAUSE) {
                _request(protocolId, log_, 0, false, 2, simulation);
            }
            return;
        }
        staleAlert[protocolId] = false;
        _record(protocolId, answer, uint64(updatedAt));
        emit ObservationAccepted(protocolId, roundId, log_.txHash, simulation);
        if (observationCount[protocolId] < HISTORY_SIZE) {
            emit Warmup(protocolId, observationCount[protocolId], HISTORY_SIZE);
            return;
        }
        int64[8] memory features = _features(protocolId);
        int256 logit = 0;
        try IAugurModel(config.model).infer(features) returns (int256 result) {
            logit = result;
        } catch {
            emit ModelUnavailable(protocolId, config.model);
            if (config.stalePolicy == StalePolicy.REQUEST_PAUSE) {
                _request(protocolId, log_, 0, false, 2, simulation);
            }
            return;
        }
        emit Assessment(protocolId, roundId, config.model, logit, config.threshold, simulation);
        if (logit >= config.threshold) {
            _request(protocolId, log_, logit, true, simulation ? 1 : 0, simulation);
        }
    }

    function _record(bytes32 protocolId, int256 price, uint64 timestamp) internal {
        uint256 count = observationCount[protocolId];
        uint256 head = historyHead[protocolId];
        if (count < HISTORY_SIZE) {
            history[protocolId][(head + count) % HISTORY_SIZE] = ObservationPoint(price, timestamp);
            observationCount[protocolId] = count + 1;
        } else {
            history[protocolId][head] = ObservationPoint(price, timestamp);
            historyHead[protocolId] = (head + 1) % HISTORY_SIZE;
        }
    }

    function _point(bytes32 protocolId, uint256 age) internal view returns (ObservationPoint memory) {
        uint256 index = (historyHead[protocolId] + observationCount[protocolId] - 1 - age) % HISTORY_SIZE;
        return history[protocolId][index];
    }

    function _returnPct(int256 current, int256 previous) internal pure returns (int256) {
        return ((current * SCALE / previous) - SCALE) * 100;
    }

    function _mul(int256 left, int256 right) internal pure returns (int256) {
        int256 product = left * right;
        return product < 0 ? -((-product + SCALE / 2) / SCALE) : (product + SCALE / 2) / SCALE;
    }

    function _sqrt(int256 value) internal pure returns (int256) {
        if (value <= 0) return 0;
        int256 guess = value;
        for (uint256 index = 0; index < 24; ++index) {
            int256 next = (guess + value * SCALE / guess) / 2;
            if (next >= guess) break;
            guess = next;
        }
        return guess;
    }

    function _clip(int256 value) internal pure returns (int64) {
        if (value > FEATURE_LIMIT) return int64(FEATURE_LIMIT);
        if (value < -FEATURE_LIMIT) return int64(-FEATURE_LIMIT);
        return int64(value);
    }

    function _features(bytes32 protocolId) internal view returns (int64[8] memory features) {
        ObservationPoint memory newest = _point(protocolId, 0);
        features[0] = _clip(_returnPct(newest.price, _point(protocolId, 1).price));
        features[1] = _clip(_returnPct(newest.price, _point(protocolId, 4).price));
        features[2] = _clip(_returnPct(newest.price, _point(protocolId, 12).price));
        int256[12] memory returns_;
        int256 sum = 0;
        int256 priceSum = 0;
        int256 maximum = newest.price;
        int256 minimum = newest.price;
        int256 dayMaximum = newest.price;
        for (uint256 index = 0; index < 12; ++index) {
            ObservationPoint memory current = _point(protocolId, index);
            ObservationPoint memory previous = _point(protocolId, index + 1);
            returns_[index] = _returnPct(current.price, previous.price);
            sum += returns_[index];
            priceSum += current.price;
            if (current.price > maximum) maximum = current.price;
            if (current.price < minimum) minimum = current.price;
        }
        for (uint256 index = 0; index < 24; ++index) {
            int256 price = _point(protocolId, index).price;
            if (price > dayMaximum) dayMaximum = price;
        }
        int256 mean = sum / 12;
        int256 variance = 0;
        for (uint256 index = 0; index < 12; ++index) {
            variance += _mul(returns_[index] - mean, returns_[index] - mean);
        }
        features[3] = _clip(_sqrt(variance / 12));
        int256 meanPrice = priceSum / 12;
        features[4] = _clip(_returnPct(newest.price, meanPrice));
        features[5] = _clip(_returnPct(maximum, minimum));
        features[6] = _clip(_returnPct(newest.price, dayMaximum));
        uint64 previousTimestamp = _point(protocolId, 1).timestamp;
        uint64 gap = newest.timestamp > previousTimestamp ? newest.timestamp - previousTimestamp : 0;
        features[7] = _clip(int256(uint256(gap)) * SCALE / 1 days);
    }

    function _request(
        bytes32 protocolId,
        LogRecord calldata log_,
        int256 logit,
        bool inferred,
        uint8 reason,
        bool simulation
    ) internal {
        if (incidentPending[protocolId] || incidentPaused[protocolId]) {
            emit RequestSuppressed(protocolId, incidentEpisode[protocolId], "incident awaits destination confirmation or recovery");
            return;
        }
        uint64 episode = incidentEpisode[protocolId] + 1;
        incidentEpisode[protocolId] = episode;
        incidentAttempt[protocolId] = 0;
        incidentPending[protocolId] = true;
        incidentRound[protocolId] = uint80(log_.topic2);
        incidentOriginTxHash[protocolId] = log_.txHash;
        bytes32 requestId = keccak256(abi.encodePacked(
            protocolId,
            episode,
            uint8(0),
            log_.txHash,
            log_.logIndex,
            protocols[protocolId].model
        ));
        _deliver(protocolId, requestId, logit, inferred, reason, simulation);
    }

    /// @notice Operator-led bounded retry. Timeout is never treated as proof of destination failure.
    function retryIncident(bytes32 protocolId) external onlyRole(CONFIG_ADMIN_ROLE) {
        if (!incidentPending[protocolId] || incidentPaused[protocolId]) revert NoPendingIncident();
        ProtocolConfig memory config = protocols[protocolId];
        uint8 attempt = incidentAttempt[protocolId];
        if (attempt >= config.maxRetries) revert RetryLimit(config.maxRetries);
        attempt += 1;
        incidentAttempt[protocolId] = attempt;
        bytes32 requestId = keccak256(abi.encodePacked(
            protocolId,
            incidentEpisode[protocolId],
            attempt,
            block.timestamp,
            activeRequestId[protocolId]
        ));
        _deliver(protocolId, requestId, 0, false, lastRequestReason[protocolId], false);
    }

    function _deliver(
        bytes32 protocolId,
        bytes32 requestId,
        int256 logit,
        bool inferred,
        uint8 reason,
        bool /* simulation */
    ) internal {
        ProtocolConfig memory config = protocols[protocolId];
        uint64 expiry = uint64(block.timestamp + config.callbackTtlSeconds);
        activeRequestId[protocolId] = requestId;
        lastRequestReason[protocolId] = reason;
        bytes memory payload = abi.encodeWithSignature(
            "pauseFromReactive(address,bytes32,bytes32,uint64,uint64,int256,uint8)",
            address(0),
            protocolId,
            requestId,
            incidentEpisode[protocolId],
            expiry,
            logit,
            reason
        );
        SYSTEM.requestCallbackV_1_0(ISystemContract.CallbackConfiguration_V_1_0({
            chainId: originChainId,
            recipient: config.callbackRecipient,
            gasLimit: callbackGasLimit,
            payload: payload
        }));
        emit ActionRequested(
            protocolId,
            requestId,
            incidentRound[protocolId],
            incidentEpisode[protocolId],
            incidentAttempt[protocolId],
            expiry,
            logit,
            inferred,
            reason,
            config.model,
            config.threshold,
            incidentOriginTxHash[protocolId]
        );
    }

    function coverDebt() external {
        _coverDebt();
    }
}
