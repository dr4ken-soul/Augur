// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Script } from "forge-std/Script.sol";

interface ReactiveFaucet {
    function request(address recipient) external payable;
}

contract RequestReactiveFaucet is Script {
    function run() external {
        uint256 key = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address recipient = vm.addr(key);
        address faucet = 0x2afaFD298b23b62760711756088F75B7409f5967;

        vm.startBroadcast(key);
        ReactiveFaucet(faucet).request{value: 0.01 ether}(recipient);
        vm.stopBroadcast();
    }
}
