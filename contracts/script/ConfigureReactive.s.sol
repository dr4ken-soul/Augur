// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { AugurReactiveMonitor } from "../src/AugurReactiveMonitor.sol";

interface ModelMetadata { function RECOMMENDED_THRESHOLD() external view returns (int256); }

contract ConfigureReactive is Script {
    function run() external {
        uint256 key = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address monitorAddress = vm.envAddress("REACTIVE_MONITOR_ADDRESS");
        address model = vm.envAddress("MODEL_ADDRESS");
        address callback = vm.envAddress("CALLBACK_ADAPTER_ADDRESS");
        bytes32 protocolId = vm.envBytes32("PROTOCOL_ID");
        uint8 stalePolicy = uint8(vm.envUint("STALE_POLICY"));
        uint64 maxStale = uint64(vm.envUint("MAX_STALE_SECONDS"));
        uint8 maxRetries = uint8(vm.envUint("MAX_RETRIES"));
        uint64 ttl = uint64(vm.envUint("CALLBACK_TTL_SECONDS"));
        int256 threshold = ModelMetadata(model).RECOMMENDED_THRESHOLD();
        vm.startBroadcast(key);
        AugurReactiveMonitor(payable(monitorAddress)).configureProtocol(
            protocolId,
            model,
            threshold,
            AugurReactiveMonitor.StalePolicy(stalePolicy),
            maxStale,
            maxRetries,
            ttl,
            callback,
            true
        );
        vm.stopBroadcast();
    }
}
