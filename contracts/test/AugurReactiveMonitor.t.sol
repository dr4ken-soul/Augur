// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Test } from "forge-std/Test.sol";
import { IReactive } from "@reactive/src/interfaces/IReactive.sol";
import { MockReactiveSystem } from "./mocks/MockReactiveSystem.sol";
import { AugurReactiveMonitor } from "../src/AugurReactiveMonitor.sol";
import { AugurModelV1 } from "../src/AugurModelV1.sol";

contract AugurReactiveMonitorTest is Test {
    address constant SYSTEM = 0x8888888888888888888888888888888888888888;
    address constant ORIGIN = address(0xAAAA);
    address constant VAULT = address(0xBBBB);
    address constant RECIPIENT = address(0xCCCC);
    bytes32 constant PROTOCOL = bytes32(uint256(1));
    MockReactiveSystem system;
    AugurReactiveMonitor monitor;
    AugurModelV1 model;
    uint256 nonce;

    function setUp() public {
        MockReactiveSystem implementation = new MockReactiveSystem();
        vm.etch(SYSTEM, address(implementation).code);
        system = MockReactiveSystem(payable(SYSTEM));
        model = new AugurModelV1();
        monitor = new AugurReactiveMonitor(84532, ORIGIN, VAULT, 500_000, address(this));
        _configure(AugurReactiveMonitor.StalePolicy.REQUEST_PAUSE, type(int256).min, 3600);
    }

    function _configure(AugurReactiveMonitor.StalePolicy policy, int256 threshold, uint64 maxStale) internal {
        monitor.configureProtocol(PROTOCOL, address(model), threshold, policy, maxStale, 2, 3600, RECIPIENT, true);
    }

    function _observation(
        int256 answer,
        uint256 updatedAt,
        uint256 observedAt,
        uint80 roundId,
        bool simulation,
        bool sequencerUp
    ) internal view returns (IReactive.LogRecord memory record) {
        record.chainId = 84532;
        record.contractAddress = ORIGIN;
        record.topic0 = monitor.OBSERVATION_TOPIC_0();
        record.topic1 = uint256(PROTOCOL);
        record.topic2 = uint256(roundId);
        record.opCode = 3;
        record.data = abi.encode(
            answer,
            updatedAt,
            observedAt,
            address(0x1234),
            address(0x5678),
            uint8(8),
            sequencerUp,
            simulation,
            bytes32(uint256(1))
        );
    }

    function _react(IReactive.LogRecord memory record) internal {
        ++nonce;
        if (record.txHash == 0) record.txHash = nonce;
        vm.prank(SYSTEM);
        monitor.react(record);
    }

    function _warm() internal {
        for (uint256 index = 0; index < 24; ++index) {
            _react(_observation(int256(2000_00000000 + index * 100000), 1000 + index * 3600, 1000 + index * 3600, uint80(index + 1), false, true));
        }
    }

    function testOnlySystemCanSupplyLogs() public {
        IReactive.LogRecord memory record = _observation(2000_00000000, 1, 1, 1, false, true);
        vm.expectRevert();
        monitor.react(record);
    }

    function testWarmupThenActualModelInferenceRequestsCallback() public {
        _warm();
        assertEq(system.callbackCount(), 0);
        assertEq(monitor.observationCount(PROTOCOL), 24);
        _react(_observation(2001_00000000, 1000 + 24 * 3600, 1000 + 24 * 3600, 25, false, true));
        assertEq(system.callbackCount(), 1);
        assertTrue(monitor.incidentPending(PROTOCOL));
        assertEq(monitor.incidentAttempt(PROTOCOL), 0);
        assertTrue(monitor.activeRequestId(PROTOCOL) != bytes32(0));
    }

    function testDuplicateAndOutOfOrderLogsDoNotDoubleRequest() public {
        _warm();
        IReactive.LogRecord memory record = _observation(2001_00000000, 1000 + 24 * 3600, 1000 + 24 * 3600, 25, false, true);
        record.txHash = 42;
        _react(record);
        _react(record);
        assertEq(system.callbackCount(), 1);
        _react(_observation(1999_00000000, 999, 999, 24, false, true));
        assertEq(system.callbackCount(), 1);
    }

    function testContinueAndAlertDoesNotPauseForStaleInput() public {
        _configure(AugurReactiveMonitor.StalePolicy.CONTINUE_AND_ALERT, type(int256).min, 100);
        _react(_observation(2000_00000000, 1000, 5000, 1, false, true));
        assertEq(system.callbackCount(), 0);
        assertTrue(monitor.staleAlert(PROTOCOL));
    }

    function testRequestPauseStalePolicySkipsInferenceAndRequestsSafetyCallback() public {
        _react(_observation(2000_00000000, 1000, 5000, 1, false, true));
        assertEq(system.callbackCount(), 1);
        assertEq(monitor.lastRequestReason(PROTOCOL), 2);
    }

    function testSequencerOutageUsesExplicitSafetyPolicy() public {
        _react(_observation(2000_00000000, 1000, 1000, 1, false, false));
        assertEq(system.callbackCount(), 1);
        assertEq(monitor.lastRequestReason(PROTOCOL), 2);
    }

    function testOperatorRetryIsBounded() public {
        _react(_observation(2000_00000000, 1000, 5000, 1, false, true));
        monitor.retryIncident(PROTOCOL);
        monitor.retryIncident(PROTOCOL);
        assertEq(system.callbackCount(), 3);
        vm.expectRevert();
        monitor.retryIncident(PROTOCOL);
    }

    function testConfirmedPauseResumeAndSafeRearm() public {
        _react(_observation(2000_00000000, 1000, 5000, 1, false, true));
        bytes32 requestId = monitor.activeRequestId(PROTOCOL);
        IReactive.LogRecord memory pause;
        pause.chainId = 84532;
        pause.contractAddress = VAULT;
        pause.topic0 = monitor.PAUSE_CONFIRMED_TOPIC_0();
        pause.topic1 = uint256(PROTOCOL);
        pause.topic2 = uint256(requestId);
        pause.opCode = 3;
        pause.data = abi.encode(uint64(1), false);
        _react(pause);
        assertTrue(monitor.incidentPaused(PROTOCOL));
        IReactive.LogRecord memory resume;
        resume.chainId = 84532;
        resume.contractAddress = VAULT;
        resume.topic0 = monitor.RESUME_CONFIRMED_TOPIC_0();
        resume.topic1 = uint256(PROTOCOL);
        resume.opCode = 2;
        resume.data = abi.encode(uint64(1), uint64(7000));
        _react(resume);
        assertFalse(monitor.incidentPaused(PROTOCOL));
        assertEq(monitor.activeRequestId(PROTOCOL), bytes32(0));
        _react(_observation(2000_00000000, 1000, 5000, 2, false, true));
        assertEq(monitor.incidentEpisode(PROTOCOL), 2);
    }

    function testFinalInferenceGasWithinReactiveCap() public {
        _warm();
        uint256 gasBefore = gasleft();
        _react(_observation(2001_00000000, 1000 + 24 * 3600, 1000 + 24 * 3600, 25, false, true));
        uint256 gasUsed = gasBefore - gasleft();
        assertLt(gasUsed, 900_000);
    }
}
