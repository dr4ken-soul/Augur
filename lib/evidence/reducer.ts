import type {
  ActionRequestInput,
  EvidenceEvent,
  EvidenceState,
  ObservationInput,
  PauseInput,
  ResumeInput,
  StageEvidence,
} from "./types";

export function createInitialState(): EvidenceState {
  return { version: 1, observations: [], events: [], cursors: {} };
}

function observationId(input: Pick<ObservationInput, "chainId" | "txHash" | "logIndex">) {
  return `${input.chainId}:${input.txHash}:${input.logIndex}`;
}

function pending(chainId: number): StageEvidence {
  return { status: "pending", chainId };
}

function observed(input: {
  chainId: number;
  txHash: string;
  blockNumber: string;
  blockTimestamp: number;
}): StageEvidence {
  return {
    status: "observed",
    chainId: input.chainId,
    txHash: input.txHash,
    blockNumber: input.blockNumber,
    blockTimestamp: input.blockTimestamp,
  };
}

function sortState(state: EvidenceState): EvidenceState {
  state.observations.sort((a, b) => b.observedAt - a.observedAt || b.blockNumber.localeCompare(a.blockNumber));
  state.events.sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id));
  return state;
}

export function applyObservation(state: EvidenceState, input: ObservationInput): EvidenceState {
  const id = observationId(input);
  const index = state.observations.findIndex((item) => item.id === id);
  const value = { ...input, id };
  if (index >= 0) state.observations[index] = value;
  else state.observations.push(value);
  return sortState(state);
}

export function applyActionRequest(state: EvidenceState, input: ActionRequestInput): EvidenceState {
  const existing = state.events.find((event) => event.id === input.requestId);
  const originObservation = state.observations.find(
    (observation) => observation.chainId !== input.chainId && observation.txHash === input.originTxHash,
  );
  const base: EvidenceEvent = existing ?? {
    id: input.requestId,
    protocolId: input.protocolId,
    requestId: input.requestId,
    roundId: input.roundId,
    originTxHash: input.originTxHash,
    episode: input.episode,
    attempt: input.attempt,
    expiry: input.expiry,
    status: "action_pending",
    simulation: input.reason === 1 || originObservation?.simulation === true,
    stages: {
      origin: input.originTxHash
        ? {
            status: originObservation ? "observed" : "pending",
            chainId: originObservation?.chainId ?? 0,
            txHash: input.originTxHash,
            blockNumber: originObservation?.blockNumber,
            blockTimestamp: originObservation?.blockTimestamp,
          }
        : pending(0),
      reactive: observed(input),
      destination: pending(84532),
    },
    updatedAt: input.blockTimestamp,
  };
  base.attempt = input.attempt;
  base.expiry = input.expiry;
  base.updatedAt = Math.max(base.updatedAt, input.blockTimestamp);
  base.stages.reactive = observed(input);
  base.model = {
    address: input.model,
    logit: input.inferred ? input.logit : undefined,
    threshold: input.threshold,
    inferred: input.inferred,
  };
  if (base.status !== "pause_confirmed") base.status = "action_pending";
  if (!existing) state.events.push(base);
  return sortState(state);
}

export function applyPause(state: EvidenceState, input: PauseInput): EvidenceState {
  let event = state.events.find((item) => item.id === input.requestId);
  if (!event) {
    event = {
      id: input.requestId,
      protocolId: input.protocolId,
      requestId: input.requestId,
      roundId: "0",
      episode: input.episode,
      attempt: 0,
      expiry: 0,
      status: "action_pending",
      simulation: input.simulation,
      stages: { origin: pending(0), reactive: pending(5318007), destination: pending(input.chainId) },
      updatedAt: input.blockTimestamp,
    };
    state.events.push(event);
  }
  event.status = "pause_confirmed";
  event.simulation = input.simulation;
  event.updatedAt = Math.max(event.updatedAt, input.blockTimestamp);
  event.stages.destination = observed(input);
  const originObservation = state.observations.find(
    (observation) => observation.txHash === event?.originTxHash,
  );
  if (
    originObservation?.observerSessionId &&
    originObservation.observerSessionId === input.observerSessionId &&
    originObservation.observedMonotonicMs !== undefined &&
    input.observedMonotonicMs !== undefined
  ) {
    event.observedElapsedMs = Math.max(0, input.observedMonotonicMs - originObservation.observedMonotonicMs);
  } else {
    delete event.observedElapsedMs;
  }
  return sortState(state);
}

export function applyResume(state: EvidenceState, input: ResumeInput): EvidenceState {
  const candidates = state.events.filter(
    (event) => event.protocolId === input.protocolId && event.episode === input.episode,
  );
  for (const event of candidates) {
    event.status = "monitoring";
    event.recovery = observed(input);
    event.updatedAt = Math.max(event.updatedAt, input.blockTimestamp);
    delete event.observedElapsedMs;
  }
  return sortState(state);
}

export function removeEvidence(state: EvidenceState, chainId: number, txHash: string): EvidenceState {
  state.observations = state.observations.filter(
    (observation) => !(observation.chainId === chainId && observation.txHash === txHash),
  );
  for (const event of state.events) {
    const originRemoved = event.stages.origin.chainId === chainId && event.stages.origin.txHash === txHash;
    const reactiveRemoved = event.stages.reactive.chainId === chainId && event.stages.reactive.txHash === txHash;
    const destinationRemoved = event.stages.destination.chainId === chainId && event.stages.destination.txHash === txHash;
    if (originRemoved) {
      event.stages.origin = { status: "unavailable", chainId, txHash };
      event.status = "action_unconfirmed";
    }
    if (reactiveRemoved) {
      event.stages.reactive = { status: "unavailable", chainId, txHash };
      event.status = "action_unconfirmed";
    }
    if (destinationRemoved) {
      event.stages.destination = { status: "pending", chainId };
      event.status = "action_pending";
      delete event.observedElapsedMs;
    }
  }
  return sortState(state);
}

export function filterEvents(
  state: EvidenceState,
  filters: { status?: string; protocolId?: string; simulation?: boolean },
): EvidenceEvent[] {
  return state.events.filter(
    (event) =>
      (!filters.status || event.status === filters.status) &&
      (!filters.protocolId || event.protocolId === filters.protocolId) &&
      (filters.simulation === undefined || event.simulation === filters.simulation),
  );
}
