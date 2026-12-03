// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { IPayable } from "@reactive/src/interfaces/IPayable.sol";
import { AugurCallbackAdapter } from "../src/AugurCallbackAdapter.sol";
import { AugurVault } from "../src/AugurVault.sol";

contract DeployCallback is Script {
    function run() external {
        uint256 key = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address proxy = vm.envOr("CALLBACK_PROXY_ADDRESS", 0x476F44b11F5C942c58f4c8E3d0300E5710743585);
        address monitor = vm.envAddress("REACTIVE_MONITOR_ADDRESS");
        address vaultAddress = vm.envAddress("VAULT_ADDRESS");
        vm.startBroadcast(key);
        AugurCallbackAdapter callback = new AugurCallbackAdapter(
            IPayable(payable(proxy)),
            monitor,
            AugurVault(payable(vaultAddress))
        );
        AugurVault(payable(vaultAddress)).grantRole(keccak256("ADAPTER_ROLE"), address(callback));
        vm.stopBroadcast();
        string memory json = "deployment";
        json = vm.serializeAddress("deployment", "callbackAdapter", address(callback));
        json = vm.serializeAddress("deployment", "reactiveMonitor", monitor);
        json = vm.serializeAddress("deployment", "vault", vaultAddress);
        json = vm.serializeAddress("deployment", "callbackProxy", proxy);
        vm.writeJson(json, "../deployments/base-sepolia-callback.json");
    }
}
