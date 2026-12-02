// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";

interface PaymentReceiver {
    function depositTo(address recipient) external payable;
}

contract FundOperations is Script {
    function run() external {
        uint256 key = vm.envUint("DEPLOYER_PRIVATE_KEY");
        uint256 amount = vm.envUint("FUNDING_WEI");
        vm.startBroadcast(key);
        if (block.chainid == 5318007) {
            address monitor = vm.envAddress("REACTIVE_MONITOR_ADDRESS");
            PaymentReceiver(0x8888888888888888888888888888888888888888).depositTo{value: amount}(monitor);
        } else if (block.chainid == 84532) {
            address callback = vm.envAddress("CALLBACK_ADAPTER_ADDRESS");
            address proxy = vm.envOr("CALLBACK_PROXY_ADDRESS", 0x476F44b11F5C942c58f4c8E3d0300E5710743585);
            PaymentReceiver(proxy).depositTo{value: amount}(callback);
        } else {
            revert("unsupported funding chain");
        }
        vm.stopBroadcast();
    }
}
