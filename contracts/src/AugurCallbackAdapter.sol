// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { IPayable } from "@reactive/src/interfaces/IPayable.sol";
import { AbstractCallback } from "@reactive/src/base/AbstractCallback.sol";
import { AugurVault } from "./AugurVault.sol";

/// @notice Omni callback receiver. Both the official proxy and injected reactive sender are required.
contract AugurCallbackAdapter is AbstractCallback {
    error InvalidRequest();
    error InvalidReason(uint8 reason);

    event CallbackAccepted(
        bytes32 indexed protocolId,
        bytes32 indexed requestId,
        uint64 episode,
        int256 logit,
        uint8 reason
    );
    event CallbackIgnored(bytes32 indexed requestId, string reason);

    AugurVault public immutable vault;
    mapping(bytes32 => bool) public consumed;

    constructor(IPayable callbackProxy_, address callbackSender_, AugurVault vault_)
        AbstractCallback(callbackProxy_, callbackSender_)
    {
        vault = vault_;
    }

    /// @param reason 0 = live model assessment, 1 = controlled simulation, 2 = invalid/stale safety policy.
    function pauseFromReactive(
        address reactive_,
        bytes32 protocolId,
        bytes32 requestId,
        uint64 episode,
        uint64 expiry,
        int256 logit,
        uint8 reason
    ) external onlyServiceProvider onlyCallbackSender(reactive_) {
        if (protocolId == bytes32(0) || requestId == bytes32(0) || episode == 0) revert InvalidRequest();
        if (reason > 2) revert InvalidReason(reason);
        if (consumed[requestId]) {
            emit CallbackIgnored(requestId, "duplicate request");
            return;
        }
        consumed[requestId] = true;
        bool changed = vault.pauseFromAdapter(protocolId, requestId, episode, expiry, reason == 1);
        if (!changed) {
            emit CallbackIgnored(requestId, "destination already paused");
            return;
        }
        // The destination is a trusted contract and reverts atomically on failure.
        // forge-lint: disable-next-line(reentrancy-events)
        emit CallbackAccepted(protocolId, requestId, episode, logit, reason);
    }

    function coverDebt() external {
        _coverDebt();
    }
}
