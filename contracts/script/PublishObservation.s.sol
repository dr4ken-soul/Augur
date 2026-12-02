// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { FeedObservationAdapter } from "../src/FeedObservationAdapter.sol";

contract PublishObservation is Script {
    function run() external {
        uint256 key = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address origin = vm.envAddress("ORIGIN_ADAPTER_ADDRESS");
        bytes32 protocolId = vm.envBytes32("PROTOCOL_ID");
        vm.startBroadcast(key);
        FeedObservationAdapter(origin).publishLatest(protocolId);
        vm.stopBroadcast();
    }
}
