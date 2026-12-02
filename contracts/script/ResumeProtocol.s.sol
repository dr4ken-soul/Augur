// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";
import { AugurVault } from "../src/AugurVault.sol";

contract ResumeProtocol is Script {
    function run() external {
        uint256 key = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address vaultAddress = vm.envAddress("VAULT_ADDRESS");
        bytes32 protocolId = vm.envBytes32("PROTOCOL_ID");
        AugurVault vault = AugurVault(payable(vaultAddress));
        uint64 episode = vault.latestEpisode(protocolId);
        require(vault.paused(protocolId), "protocol is not paused");
        vm.startBroadcast(key);
        vault.resume(protocolId, episode);
        vm.stopBroadcast();
    }
}
