// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { AccessControl } from "@openzeppelin/contracts/access/AccessControl.sol";
import { ReentrancyGuard } from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice Genuine opt-in testnet vault with episode-safe protective pause and manual recovery.
contract AugurVault is AccessControl, ReentrancyGuard {
    bytes32 public constant CONFIG_ADMIN_ROLE = keccak256("CONFIG_ADMIN_ROLE");
    bytes32 public constant RECOVERY_ROLE = keccak256("RECOVERY_ROLE");
    bytes32 public constant FALLBACK_TRIGGER_ROLE = keccak256("FALLBACK_TRIGGER_ROLE");
    bytes32 public constant ADAPTER_ROLE = keccak256("ADAPTER_ROLE");

    error ProtocolIsPaused(bytes32 protocolId);
    error ProtocolIsNotPaused(bytes32 protocolId);
    error OldEpisode(uint64 supplied, uint64 latest);
    error OldCallback(uint64 episode);
    error InvalidExpiry(uint64 expiry);
    error InsufficientBalance(uint256 requested, uint256 available);
    error TransferFailed();
    error FallbackDisabled(bytes32 protocolId);

    event PauseConfirmed(bytes32 indexed protocolId, bytes32 indexed requestId, uint64 episode, bool simulation);
    event ResumeConfirmed(bytes32 indexed protocolId, uint64 episode, uint64 resumedAt);
    event FallbackTriggered(bytes32 indexed protocolId, uint64 episode, address trigger);
    event FallbackConfigured(bytes32 indexed protocolId, bool enabled);
    event Deposited(bytes32 indexed protocolId, address indexed account, uint256 amount);
    event Withdrawn(bytes32 indexed protocolId, address indexed account, uint256 amount);

    mapping(bytes32 => bool) public paused;
    mapping(bytes32 => uint64) public latestEpisode;
    mapping(bytes32 => bool) public fallbackEnabled;
    mapping(bytes32 => bool) public usedRequest;
    mapping(bytes32 => mapping(address => uint256)) public balances;

    constructor(address admin, address fallbackOperator) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(CONFIG_ADMIN_ROLE, admin);
        _grantRole(RECOVERY_ROLE, admin);
        _grantRole(FALLBACK_TRIGGER_ROLE, fallbackOperator);
    }

    function pauseFromAdapter(
        bytes32 protocolId,
        bytes32 requestId,
        uint64 episode,
        uint64 expiry,
        bool simulation
    ) external onlyRole(ADAPTER_ROLE) returns (bool) {
        if (expiry <= block.timestamp || expiry > block.timestamp + 30 days) {
            revert InvalidExpiry(expiry);
        }
        return _pause(protocolId, requestId, episode, simulation);
    }

    /// @notice Independent authorised trigger. It never activates without explicit protocol opt-in.
    function fallbackPause(bytes32 protocolId, uint64 episode) external onlyRole(FALLBACK_TRIGGER_ROLE) {
        if (!fallbackEnabled[protocolId]) revert FallbackDisabled(protocolId);
        bytes32 requestId = keccak256(abi.encodePacked("independent-fallback", protocolId, episode));
        _pause(protocolId, requestId, episode, false);
        emit FallbackTriggered(protocolId, episode, msg.sender);
    }

    function _pause(
        bytes32 protocolId,
        bytes32 requestId,
        uint64 episode,
        bool simulation
    ) internal returns (bool) {
        if (usedRequest[requestId]) return false;
        uint64 latest = latestEpisode[protocolId];
        if (episode < latest) revert OldEpisode(episode, latest);
        if (episode == latest && latest != 0 && !paused[protocolId]) revert OldCallback(episode);
        usedRequest[requestId] = true;
        latestEpisode[protocolId] = episode;
        paused[protocolId] = true;
        emit PauseConfirmed(protocolId, requestId, episode, simulation);
        return true;
    }

    /// @notice Manual authorised recovery. Confirmation is the event; there is no automatic re-arm.
    function resume(bytes32 protocolId, uint64 episode) external onlyRole(RECOVERY_ROLE) {
        if (!paused[protocolId]) revert ProtocolIsNotPaused(protocolId);
        uint64 latest = latestEpisode[protocolId];
        if (episode != latest) revert OldEpisode(episode, latest);
        paused[protocolId] = false;
        emit ResumeConfirmed(protocolId, episode, uint64(block.timestamp));
    }

    function setFallbackEnabled(bytes32 protocolId, bool enabled) external onlyRole(CONFIG_ADMIN_ROLE) {
        fallbackEnabled[protocolId] = enabled;
        emit FallbackConfigured(protocolId, enabled);
    }

    function deposit(bytes32 protocolId) external payable nonReentrant {
        if (paused[protocolId]) revert ProtocolIsPaused(protocolId);
        balances[protocolId][msg.sender] += msg.value;
        emit Deposited(protocolId, msg.sender, msg.value);
    }

    function withdraw(bytes32 protocolId, uint256 amount) external nonReentrant {
        if (paused[protocolId]) revert ProtocolIsPaused(protocolId);
        uint256 available = balances[protocolId][msg.sender];
        if (available < amount) revert InsufficientBalance(amount, available);
        balances[protocolId][msg.sender] = available - amount;
        emit Withdrawn(protocolId, msg.sender, amount);
        (bool success,) = msg.sender.call{value: amount}("");
        if (!success) revert TransferFailed();
    }

    receive() external payable {
        revert("use deposit");
    }
}
