// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Test } from "forge-std/Test.sol";
import { IPayable } from "@reactive/src/interfaces/IPayable.sol";
import { MockCallbackProxy } from "./mocks/MockCallbackProxy.sol";
import { AugurCallbackAdapter } from "../src/AugurCallbackAdapter.sol";
import { AugurVault } from "../src/AugurVault.sol";

contract AugurCallbackAdapterTest is Test {
    bytes32 constant PROTOCOL = bytes32(uint256(1));
    bytes32 constant REQUEST = bytes32(uint256(2));
    address constant REACTIVE = address(0x1234);
    address constant FALLBACK = address(0x5678);
    MockCallbackProxy proxy;
    AugurCallbackAdapter adapter;
    AugurVault vault;

    receive() external payable {}

    function setUp() public {
        proxy = new MockCallbackProxy();
        vault = new AugurVault(address(this), FALLBACK);
        adapter = new AugurCallbackAdapter(IPayable(payable(address(proxy))), REACTIVE, vault);
        vault.grantRole(vault.ADAPTER_ROLE(), address(adapter));
    }

    function _callback(bytes32 request, uint64 episode, uint64 expiry) internal {
        vm.prank(address(proxy));
        adapter.pauseFromReactive(REACTIVE, PROTOCOL, request, episode, expiry, -123, 0);
    }

    function testAuthenticCallbackPausesAndDuplicateIsIdempotent() public {
        _callback(REQUEST, 1, uint64(block.timestamp + 1 hours));
        assertTrue(vault.paused(PROTOCOL));
        assertEq(vault.latestEpisode(PROTOCOL), 1);
        _callback(REQUEST, 1, uint64(block.timestamp + 1 hours));
        assertTrue(vault.paused(PROTOCOL));
    }

    function testWrongProxyReverts() public {
        vm.expectRevert();
        adapter.pauseFromReactive(REACTIVE, PROTOCOL, REQUEST, 1, uint64(block.timestamp + 1 hours), 0, 0);
    }

    function testWrongInjectedReactiveSenderReverts() public {
        vm.prank(address(proxy));
        vm.expectRevert();
        adapter.pauseFromReactive(address(0x999), PROTOCOL, REQUEST, 1, uint64(block.timestamp + 1 hours), 0, 0);
    }

    function testExpiredCallbackReverts() public {
        vm.expectRevert();
        _callback(REQUEST, 1, uint64(block.timestamp - 1));
    }

    function testResumeAndOldCallbackReplayProtection() public {
        _callback(REQUEST, 1, uint64(block.timestamp + 1 hours));
        vault.resume(PROTOCOL, 1);
        assertFalse(vault.paused(PROTOCOL));
        vm.expectRevert();
        _callback(bytes32(uint256(3)), 1, uint64(block.timestamp + 1 hours));
        _callback(bytes32(uint256(4)), 2, uint64(block.timestamp + 1 hours));
        assertTrue(vault.paused(PROTOCOL));
        assertEq(vault.latestEpisode(PROTOCOL), 2);
    }

    function testOnlyRecoveryRoleCanResume() public {
        _callback(REQUEST, 1, uint64(block.timestamp + 1 hours));
        vm.prank(address(0x999));
        vm.expectRevert();
        vault.resume(PROTOCOL, 1);
    }

    function testFallbackRequiresOptInAndIndependentTrigger() public {
        vm.prank(FALLBACK);
        vm.expectRevert();
        vault.fallbackPause(PROTOCOL, 1);
        vault.setFallbackEnabled(PROTOCOL, true);
        vm.prank(address(0x999));
        vm.expectRevert();
        vault.fallbackPause(PROTOCOL, 1);
        vm.prank(FALLBACK);
        vault.fallbackPause(PROTOCOL, 1);
        assertTrue(vault.paused(PROTOCOL));
    }

    function testPausedVaultBlocksDepositAndWithdrawal() public {
        vault.deposit{value: 1 ether}(PROTOCOL);
        _callback(REQUEST, 1, uint64(block.timestamp + 1 hours));
        vm.expectRevert();
        vault.deposit{value: 1 ether}(PROTOCOL);
        vm.expectRevert();
        vault.withdraw(PROTOCOL, 0.5 ether);
        vault.resume(PROTOCOL, 1);
        vault.withdraw(PROTOCOL, 0.5 ether);
        assertEq(vault.balances(PROTOCOL, address(this)), 0.5 ether);
    }
}
