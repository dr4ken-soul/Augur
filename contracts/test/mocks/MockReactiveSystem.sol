// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { ISystemContract } from "@reactive/src/interfaces/ISystemContract.sol";

contract MockReactiveSystem is ISystemContract {
    uint256 public subscriptionCount;
    uint256 public callbackCount;
    mapping(uint256 => CallbackConfiguration_V_1_0) public callbacks;

    receive() external payable {}
    function debt(address) external pure returns (uint256) { return 0; }
    function subscribe(uint256, address, uint256, uint256, uint256, uint256) external {
        ++subscriptionCount;
    }
    function unsubscribe(uint256, address, uint256, uint256, uint256, uint256) external {
        if (subscriptionCount > 0) --subscriptionCount;
    }
    function requestCallback(CallbackVersion, bytes memory) external pure {
        revert("use typed callback");
    }
    function requestCallbackV_1_0(CallbackConfiguration_V_1_0 memory config_) external {
        callbacks[callbackCount] = config_;
        ++callbackCount;
    }
    function callbackPayload(uint256 index) external view returns (bytes memory) {
        return callbacks[index].payload;
    }
}
