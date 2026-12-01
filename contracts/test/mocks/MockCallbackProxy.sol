// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { IPayable } from "@reactive/src/interfaces/IPayable.sol";

contract MockCallbackProxy is IPayable {
    receive() external payable {}
    function debt(address) external pure returns (uint256) { return 0; }
}
