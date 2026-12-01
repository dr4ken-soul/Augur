// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Test } from "forge-std/Test.sol";
import { FeedObservationAdapter, AggregatorProxyInterface } from "../src/FeedObservationAdapter.sol";
import { MockFeed } from "./mocks/MockFeed.sol";

contract FeedObservationAdapterTest is Test {
    bytes32 constant PROTOCOL = bytes32(uint256(1));
    MockFeed feed;
    MockFeed sequencer;
    FeedObservationAdapter adapter;

    function setUp() public {
        feed = new MockFeed();
        sequencer = new MockFeed();
        sequencer.setRound(0, block.timestamp, 1);
        adapter = new FeedObservationAdapter(AggregatorProxyInterface(address(feed)), AggregatorProxyInterface(address(sequencer)), false, address(this));
        vm.warp(block.timestamp + 3601);
    }

    function testOperatorPublishesVerifiedProxyAndAggregatorEvidence() public {
        adapter.publishLatest(PROTOCOL);
        assertEq(adapter.observationCount(), 1);
        assertEq(adapter.lastRound(PROTOCOL), 7);
        assertEq(adapter.lastAggregator(PROTOCOL), address(0xA11CE));
    }

    function testNonOperatorCannotPublish() public {
        vm.prank(address(0x999));
        vm.expectRevert();
        adapter.publishLatest(PROTOCOL);
    }

    function testFeedUpgradeIsObservedNotSilentlyPinned() public {
        adapter.publishLatest(PROTOCOL);
        feed.setAggregator(address(0xBEEF));
        feed.setRound(2_100_00000000, block.timestamp, 8);
        adapter.publishLatest(PROTOCOL);
        assertEq(adapter.lastAggregator(PROTOCOL), address(0xBEEF));
    }

    function testInvalidAnswerReverts() public {
        feed.setRound(0, block.timestamp, 7);
        vm.expectRevert();
        adapter.publishLatest(PROTOCOL);
    }

    function testSequencerOutageRejectsLivePublication() public {
        sequencer.setRound(1, block.timestamp, 2);
        vm.expectRevert();
        adapter.publishLatest(PROTOCOL);
    }

    function testMissingSequencerRequiresExplicitTestnetOptIn() public {
        FeedObservationAdapter restricted = new FeedObservationAdapter(AggregatorProxyInterface(address(feed)), AggregatorProxyInterface(address(0)), false, address(this));
        vm.expectRevert();
        restricted.publishLatest(PROTOCOL);
        FeedObservationAdapter disclosed = new FeedObservationAdapter(AggregatorProxyInterface(address(feed)), AggregatorProxyInterface(address(0)), true, address(this));
        disclosed.publishLatest(PROTOCOL);
        assertEq(disclosed.observationCount(), 1);
    }

    function testSimulationIsExplicitlySeparateFromLiveFeed() public {
        adapter.publishSimulation(PROTOCOL, 1_500_00000000, block.timestamp, 6 hours);
        assertEq(adapter.observationCount(), 1);
        assertEq(adapter.lastRound(PROTOCOL), 1);
        assertEq(adapter.lastAggregator(PROTOCOL), address(0));
    }
}
