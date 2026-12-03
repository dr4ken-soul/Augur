// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { FeedObservationAdapter, AggregatorProxyInterface } from "../src/FeedObservationAdapter.sol";
import { AugurVault } from "../src/AugurVault.sol";

contract DeployDestination is Script {
    function run() external {
        uint256 key = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(key);
        address admin = vm.envOr("ADMIN_ADDRESS", deployer);
        address fallbackOperator = vm.envOr("FALLBACK_OPERATOR", deployer);
        address feed = vm.envAddress("FEED_PROXY_ADDRESS");
        address sequencer = vm.envOr("SEQUENCER_FEED_ADDRESS", address(0));
        bool allowMissing = vm.envOr("ALLOW_MISSING_SEQUENCER", false);
        vm.startBroadcast(key);
        FeedObservationAdapter origin = new FeedObservationAdapter(
            AggregatorProxyInterface(feed),
            AggregatorProxyInterface(sequencer),
            allowMissing,
            admin
        );
        AugurVault vault = new AugurVault(admin, fallbackOperator);
        vm.stopBroadcast();
        string memory json = "deployment";
        json = vm.serializeAddress(json, "originAdapter", address(origin));
        json = vm.serializeAddress(json, "vault", address(vault));
        json = vm.serializeAddress(json, "feedProxy", feed);
        json = vm.serializeAddress(json, "sequencerFeed", sequencer);
        json = vm.serializeBool(json, "allowMissingSequencer", allowMissing);
        vm.writeJson(json, "../deployments/base-sepolia.json");
    }
}
