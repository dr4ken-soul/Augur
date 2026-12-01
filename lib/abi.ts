export const accessControlAbi = [
  { type: "function", name: "hasRole", stateMutability: "view", inputs: [{ name: "role", type: "bytes32" }, { name: "account", type: "address" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "OPERATOR_ROLE", stateMutability: "view", inputs: [], outputs: [{ type: "bytes32" }] },
  { type: "function", name: "SIMULATION_ROLE", stateMutability: "view", inputs: [], outputs: [{ type: "bytes32" }] },
  { type: "function", name: "CONFIG_ADMIN_ROLE", stateMutability: "view", inputs: [], outputs: [{ type: "bytes32" }] },
  { type: "function", name: "RECOVERY_ROLE", stateMutability: "view", inputs: [], outputs: [{ type: "bytes32" }] },
] as const;

export const feedAbi = [
  { type: "function", name: "latestRoundData", stateMutability: "view", inputs: [], outputs: [{ name: "roundId", type: "uint80" }, { name: "answer", type: "int256" }, { name: "startedAt", type: "uint256" }, { name: "updatedAt", type: "uint256" }, { name: "answeredInRound", type: "uint80" }] },
  { type: "function", name: "decimals", stateMutability: "view", inputs: [], outputs: [{ type: "uint8" }] },
  { type: "function", name: "description", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { type: "function", name: "aggregator", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
] as const;

export const originAdapterAbi = [
  ...accessControlAbi,
  { type: "function", name: "publishLatest", stateMutability: "nonpayable", inputs: [{ name: "protocolId", type: "bytes32" }], outputs: [] },
  { type: "function", name: "publishSimulation", stateMutability: "nonpayable", inputs: [{ name: "protocolId", type: "bytes32" }, { name: "answer", type: "int256" }, { name: "updatedAt", type: "uint256" }, { name: "simulatedGapSeconds", type: "uint256" }], outputs: [] },
  { type: "function", name: "observationCount", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { type: "event", name: "Observation", inputs: [
    { name: "protocolId", type: "bytes32", indexed: true },
    { name: "roundId", type: "uint80", indexed: true },
    { name: "answer", type: "int256", indexed: false },
    { name: "updatedAt", type: "uint256", indexed: false },
    { name: "observedAt", type: "uint256", indexed: false },
    { name: "feedProxy", type: "address", indexed: false },
    { name: "aggregator", type: "address", indexed: false },
    { name: "decimals", type: "uint8", indexed: false },
    { name: "sequencerUp", type: "bool", indexed: false },
    { name: "simulation", type: "bool", indexed: false },
    { name: "sourceHash", type: "bytes32", indexed: false },
  ] },
] as const;

export const reactiveMonitorAbi = [
  ...accessControlAbi,
  { type: "function", name: "retryIncident", stateMutability: "nonpayable", inputs: [{ name: "protocolId", type: "bytes32" }], outputs: [] },
  { type: "function", name: "incidentPending", stateMutability: "view", inputs: [{ name: "protocolId", type: "bytes32" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "incidentAttempt", stateMutability: "view", inputs: [{ name: "protocolId", type: "bytes32" }], outputs: [{ type: "uint8" }] },
  { type: "function", name: "incidentEpisode", stateMutability: "view", inputs: [{ name: "protocolId", type: "bytes32" }], outputs: [{ type: "uint64" }] },
  { type: "function", name: "configureProtocol", stateMutability: "nonpayable", inputs: [
    { name: "protocolId", type: "bytes32" }, { name: "model", type: "address" }, { name: "threshold", type: "int256" }, { name: "stalePolicy", type: "uint8" }, { name: "maxStaleSeconds", type: "uint64" }, { name: "maxRetries", type: "uint8" }, { name: "callbackTtlSeconds", type: "uint64" }, { name: "callbackRecipient", type: "address" }, { name: "active", type: "bool" },
  ], outputs: [] },
  { type: "function", name: "protocols", stateMutability: "view", inputs: [{ name: "protocolId", type: "bytes32" }], outputs: [
    { name: "model", type: "address" }, { name: "threshold", type: "int256" }, { name: "stalePolicy", type: "uint8" }, { name: "maxStaleSeconds", type: "uint64" }, { name: "maxRetries", type: "uint8" }, { name: "callbackTtlSeconds", type: "uint64" }, { name: "callbackRecipient", type: "address" }, { name: "active", type: "bool" },
  ] },
  { type: "event", name: "Assessment", inputs: [
    { name: "protocolId", type: "bytes32", indexed: true }, { name: "roundId", type: "uint80", indexed: true }, { name: "model", type: "address", indexed: false }, { name: "logit", type: "int256", indexed: false }, { name: "threshold", type: "int256", indexed: false }, { name: "simulation", type: "bool", indexed: false },
  ] },
  { type: "event", name: "ActionRequested", inputs: [
    { name: "protocolId", type: "bytes32", indexed: true }, { name: "requestId", type: "bytes32", indexed: true }, { name: "roundId", type: "uint80", indexed: true }, { name: "episode", type: "uint64", indexed: false }, { name: "attempt", type: "uint8", indexed: false }, { name: "expiry", type: "uint64", indexed: false }, { name: "logit", type: "int256", indexed: false }, { name: "inferred", type: "bool", indexed: false }, { name: "reason", type: "uint8", indexed: false }, { name: "model", type: "address", indexed: false }, { name: "threshold", type: "int256", indexed: false }, { name: "originTxHash", type: "uint256", indexed: false },
  ] },
] as const;

export const vaultAbi = [
  ...accessControlAbi,
  { type: "function", name: "paused", stateMutability: "view", inputs: [{ name: "protocolId", type: "bytes32" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "latestEpisode", stateMutability: "view", inputs: [{ name: "protocolId", type: "bytes32" }], outputs: [{ type: "uint64" }] },
  { type: "function", name: "resume", stateMutability: "nonpayable", inputs: [{ name: "protocolId", type: "bytes32" }, { name: "episode", type: "uint64" }], outputs: [] },
  { type: "event", name: "PauseConfirmed", inputs: [
    { name: "protocolId", type: "bytes32", indexed: true }, { name: "requestId", type: "bytes32", indexed: true }, { name: "episode", type: "uint64", indexed: false }, { name: "simulation", type: "bool", indexed: false },
  ] },
  { type: "event", name: "ResumeConfirmed", inputs: [
    { name: "protocolId", type: "bytes32", indexed: true }, { name: "episode", type: "uint64", indexed: false }, { name: "resumedAt", type: "uint64", indexed: false },
  ] },
] as const;

export const modelAbi = [
  { type: "function", name: "MODEL_VERSION", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { type: "function", name: "RECOMMENDED_THRESHOLD", stateMutability: "view", inputs: [], outputs: [{ type: "int256" }] },
] as const;

export const evidenceAbi = [...originAdapterAbi, ...reactiveMonitorAbi, ...vaultAbi] as const;
