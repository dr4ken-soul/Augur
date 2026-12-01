export type EvidenceStatus =
  | "monitoring"
  | "warning"
  | "action_pending"
  | "pause_confirmed"
  | "action_unconfirmed";

export type StageStatus = "observed" | "pending" | "unavailable" | "failed";

export interface StageEvidence {
  status: StageStatus;
  chainId: number;
  txHash?: string;
  blockNumber?: string;
  blockTimestamp?: number;
}

export interface Observation {
  id: string;
  chainId: number;
  txHash: string;
  logIndex: number;
  protocolId: string;
  roundId: string;
  price: string;
  decimals: number;
  updatedAt: number;
  observedAt: number;
  feedProxy: string;
  aggregator: string;
  sequencerUp: boolean;
  simulation: boolean;
  sourceHash: string;
  directRead?: boolean;
  blockNumber: string;
  blockTimestamp: number;
  observerSessionId?: string;
  observedMonotonicMs?: number;
}

export interface EvidenceEvent {
  id: string;
  protocolId: string;
  requestId: string;
  roundId: string;
  originTxHash?: string;
  episode: string;
  attempt: number;
  expiry: number;
  status: EvidenceStatus;
  simulation: boolean;
  stages: {
    origin: StageEvidence;
    reactive: StageEvidence;
    destination: StageEvidence;
  };
  recovery?: StageEvidence;
  model?: {
    address: string;
    logit?: string;
    threshold?: string;
    inferred: boolean;
  };
  observedElapsedMs?: number;
  updatedAt: number;
}

export interface EvidenceState {
  version: 1;
  observations: Observation[];
  events: EvidenceEvent[];
  cursors: Record<string, string>;
}

export type ObservationInput = Omit<Observation, "id">;

export interface ActionRequestInput {
  chainId: number;
  txHash: string;
  logIndex: number;
  protocolId: string;
  requestId: string;
  roundId: string;
  originTxHash: string;
  episode: string;
  attempt: number;
  expiry: number;
  logit: string;
  threshold?: string;
  inferred: boolean;
  reason: number;
  model: string;
  blockNumber: string;
  blockTimestamp: number;
}

export interface PauseInput {
  chainId: number;
  txHash: string;
  logIndex: number;
  protocolId: string;
  requestId: string;
  episode: string;
  simulation: boolean;
  blockNumber: string;
  blockTimestamp: number;
  observerSessionId?: string;
  observedMonotonicMs?: number;
}

export interface ResumeInput {
  chainId: number;
  txHash: string;
  logIndex: number;
  protocolId: string;
  episode: string;
  resumedAt: number;
  blockNumber: string;
  blockTimestamp: number;
}
