// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Test } from "forge-std/Test.sol";
import { IReactive } from "@reactive/src/interfaces/IReactive.sol";
import { IPayable } from "@reactive/src/interfaces/IPayable.sol";
import { MockReactiveSystem } from "./mocks/MockReactiveSystem.sol";
import { MockCallbackProxy } from "./mocks/MockCallbackProxy.sol";
import { MockFeed } from "./mocks/MockFeed.sol";
import { FeedObservationAdapter, AggregatorProxyInterface } from "../src/FeedObservationAdapter.sol";
import { AugurReactiveMonitor } from "../src/AugurReactiveMonitor.sol";
import { AugurModelV1 } from "../src/AugurModelV1.sol";
import { AugurCallbackAdapter } from "../src/AugurCallbackAdapter.sol";
import { AugurVault } from "../src/AugurVault.sol";

contract AugurIntegrationTest is Test {
    address constant SYSTEM = 0x8888888888888888888888888888888888888888;
    bytes32 constant PROTOCOL = bytes32(uint256(1));
    MockReactiveSystem system;
    MockFeed feed;
    MockFeed sequencer;
    FeedObservationAdapter origin;
    AugurReactiveMonitor monitor;
    AugurModelV1 model;
    AugurVault vault;
    AugurCallbackAdapter callback;
    uint256 nonce;

    function setUp() public {
        MockReactiveSystem implementation = new MockReactiveSystem();
        vm.etch(SYSTEM, address(implementation).code);
        system = MockReactiveSystem(payable(SYSTEM));
        feed = new MockFeed();
        sequencer = new MockFeed();
        sequencer.setRound(0, block.timestamp, 1);
        origin = new FeedObservationAdapter(AggregatorProxyInterface(address(feed)), AggregatorProxyInterface(address(sequencer)), false, address(this));
        model = new AugurModelV1();
        vault = new AugurVault(address(this), address(this));
        monitor = new AugurReactiveMonitor(84532, address(origin), address(vault), 500_000, address(this));
        MockCallbackProxy proxy = new MockCallbackProxy();
        callback = new AugurCallbackAdapter(IPayable(payable(address(proxy))), address(monitor), vault);
        vault.grantRole(vault.ADAPTER_ROLE(), address(callback));
        monitor.configureProtocol(PROTOCOL, address(model), type(int256).min, AugurReactiveMonitor.StalePolicy.REQUEST_PAUSE, 3600, 1, 3600, address(callback), true);
        vm.warp(200_000);
    }

    function _publish(uint80 roundId) internal {
        uint256 timestamp = block.timestamp - (26 - uint256(roundId)) * 3600;
        feed.setRound(int256(2000_00000000 + uint256(roundId) * 100000), timestamp, roundId);
        origin.publishLatest(PROTOCOL);
        IReactive.LogRecord memory record;
        record.chainId = 84532;
        record.contractAddress = address(origin);
        record.topic0 = monitor.OBSERVATION_TOPIC_0();
        record.topic1 = uint256(PROTOCOL);
        record.topic2 = uint256(roundId);
        record.opCode = 3;
        record.txHash = ++nonce;
        record.data = abi.encode(
            int256(2000_00000000 + uint256(roundId) * 100000), timestamp, timestamp,
            address(feed), address(0xA11CE), uint8(8), true, false, bytes32(uint256(roundId))
        );
        vm.prank(SYSTEM);
        monitor.react(record);
    }

    function testOriginReactiveDestinationRecoveryLoop() public {
        for (uint80 roundId = 1; roundId <= 24; ++roundId) _publish(roundId);
        assertEq(system.callbackCount(), 0);
        _publish(25);
        assertEq(system.callbackCount(), 1);
        bytes32 requestId = monitor.activeRequestId(PROTOCOL);
        vm.prank(address(callback._SERVICE_PROVIDER()));
        callback.pauseFromReactive(address(monitor), PROTOCOL, requestId, 1, uint64(block.timestamp + 3600), 0, 0);
        assertTrue(vault.paused(PROTOCOL));
        IReactive.LogRecord memory pause;
        pause.chainId = 84532;
        pause.contractAddress = address(vault);
        pause.topic0 = monitor.PAUSE_CONFIRMED_TOPIC_0();
        pause.topic1 = uint256(PROTOCOL);
        pause.topic2 = uint256(requestId);
        pause.opCode = 3;
        pause.txHash = ++nonce;
        pause.data = abi.encode(uint64(1), false);
        vm.prank(SYSTEM);
        monitor.react(pause);
        assertTrue(monitor.incidentPaused(PROTOCOL));
        vault.resume(PROTOCOL, 1);
        IReactive.LogRecord memory resume;
        resume.chainId = 84532;
        resume.contractAddress = address(vault);
        resume.topic0 = monitor.RESUME_CONFIRMED_TOPIC_0();
        resume.topic1 = uint256(PROTOCOL);
        resume.opCode = 2;
        resume.txHash = ++nonce;
        resume.data = abi.encode(uint64(1), uint64(block.timestamp));
        vm.prank(SYSTEM);
        monitor.react(resume);
        assertFalse(monitor.incidentPaused(PROTOCOL));
        _publish(26);
        assertEq(monitor.incidentEpisode(PROTOCOL), 2);
        assertEq(system.callbackCount(), 2);
    }
}
