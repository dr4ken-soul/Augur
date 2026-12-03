// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { AugurModelV1 } from "../src/AugurModelV1.sol";
import { AugurReactiveMonitor } from "../src/AugurReactiveMonitor.sol";

contract DeployReactive is Script {
    function run() external {
        uint256 key = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address admin = vm.envOr("ADMIN_ADDRESS", vm.addr(key));
        address originAdapter = vm.envAddress("ORIGIN_ADAPTER_ADDRESS");
        address vault = vm.envAddress("VAULT_ADDRESS");
        uint64 callbackGas = uint64(vm.envOr("CALLBACK_GAS_LIMIT", uint256(500_000)));
        vm.startBroadcast(key);
        AugurModelV1 model = new AugurModelV1();
        AugurReactiveMonitor monitor = new AugurReactiveMonitor(84532, originAdapter, vault, callbackGas, admin);
        vm.stopBroadcast();
        string memory json = "deployment";
        json = vm.serializeAddress("deployment", "model", address(model));
        json = vm.serializeAddress("deployment", "reactiveMonitor", address(monitor));
        json = vm.serializeAddress("deployment", "originAdapter", originAdapter);
        json = vm.serializeAddress("deployment", "vault", vault);
        vm.writeJson(json, "../deployments/lasna.json");
    }
}
