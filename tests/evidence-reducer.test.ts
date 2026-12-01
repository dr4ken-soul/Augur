import { describe, expect, it } from "vitest";
import {
  applyActionRequest,
  applyObservation,
  applyPause,
  applyResume,
  createInitialState,
  filterEvents,
  removeEvidence,
} from "@/lib/evidence/reducer";

const origin = {
  chainId: 84532,
  txHash: "0xaaa",
  logIndex: 0,
  protocolId: "0x01",
  roundId: "7",
  price: "200000000000",
  decimals: 8,
  updatedAt: 1000,
  observedAt: 1001,
  feedProxy: "0x1234",
  aggregator: "0x5678",
  sequencerUp: true,
  simulation: false,
  sourceHash: "0xbbbb",
  blockNumber: "100",
  blockTimestamp: 1001,
  observerSessionId: "session-a",
  observedMonotonicMs: 50,
};

describe("canonical evidence reducer", () => {
  it("deduplicates origin logs and correlates the same request across chains", () => {
    let state = createInitialState();
    state = applyObservation(state, origin);
    state = applyObservation(state, origin);
    expect(state.observations).toHaveLength(1);
    state = applyActionRequest(state, {
      chainId: 5318007,
      txHash: "0xccc",
      logIndex: 1,
      protocolId: "0x01",
      requestId: "0xreq",
      roundId: "7",
      originTxHash: "0xaaa",
      episode: "1",
      attempt: 0,
      expiry: 5000,
      logit: "1200000",
      threshold: "1000000",
      inferred: true,
      reason: 0,
      model: "0xmodel",
      blockNumber: "200",
      blockTimestamp: 1002,
    });
    state = applyPause(state, {
      chainId: 84532,
      txHash: "0xddd",
      logIndex: 0,
      protocolId: "0x01",
      requestId: "0xreq",
      episode: "1",
      simulation: false,
      blockNumber: "300",
      blockTimestamp: 1004,
      observerSessionId: "session-a",
      observedMonotonicMs: 230,
    });
    expect(state.events).toHaveLength(1);
    expect(state.events[0].status).toBe("pause_confirmed");
    expect(state.events[0].observedElapsedMs).toBe(180);
    expect(state.events[0].stages.destination.txHash).toBe("0xddd");
  });

  it("never reconstructs elapsed time across observer sessions", () => {
    let state = createInitialState();
    state = applyObservation(state, origin);
    state = applyActionRequest(state, {
      chainId: 5318007, txHash: "0xccc", logIndex: 1, protocolId: "0x01", requestId: "0xreq", roundId: "7", originTxHash: "0xaaa", episode: "1", attempt: 0, expiry: 5000, logit: "1", threshold: "0", inferred: true, reason: 0, model: "0xmodel", blockNumber: "200", blockTimestamp: 1002,
    });
    state = applyPause(state, {
      chainId: 84532, txHash: "0xddd", logIndex: 0, protocolId: "0x01", requestId: "0xreq", episode: "1", simulation: false, blockNumber: "300", blockTimestamp: 1004, observerSessionId: "session-b", observedMonotonicMs: 900,
    });
    expect(state.events[0].observedElapsedMs).toBeUndefined();
  });

  it("reorg removal never leaves a confirmed destination", () => {
    let state = createInitialState();
    state = applyObservation(state, origin);
    state = applyActionRequest(state, {
      chainId: 5318007, txHash: "0xccc", logIndex: 1, protocolId: "0x01", requestId: "0xreq", roundId: "7", originTxHash: "0xaaa", episode: "1", attempt: 0, expiry: 5000, logit: "1", threshold: "0", inferred: true, reason: 0, model: "0xmodel", blockNumber: "200", blockTimestamp: 1002,
    });
    state = applyPause(state, {
      chainId: 84532, txHash: "0xddd", logIndex: 0, protocolId: "0x01", requestId: "0xreq", episode: "1", simulation: false, blockNumber: "300", blockTimestamp: 1004,
    });
    state = removeEvidence(state, 84532, "0xddd");
    expect(state.events[0].status).toBe("action_pending");
    expect(state.events[0].stages.destination.status).toBe("pending");
    expect(state.events[0].observedElapsedMs).toBeUndefined();
  });

  it("resume closes the episode and filters only indexed fields", () => {
    let state = createInitialState();
    state = applyActionRequest(state, {
      chainId: 5318007, txHash: "0xccc", logIndex: 1, protocolId: "0x01", requestId: "0xreq", roundId: "7", originTxHash: "0xaaa", episode: "1", attempt: 0, expiry: 5000, logit: "1", threshold: "0", inferred: true, reason: 0, model: "0xmodel", blockNumber: "200", blockTimestamp: 1002,
    });
    state = applyResume(state, {
      chainId: 84532, txHash: "0xeee", logIndex: 0, protocolId: "0x01", episode: "1", resumedAt: 1005, blockNumber: "301", blockTimestamp: 1005,
    });
    expect(state.events[0].status).toBe("monitoring");
    expect(filterEvents(state, { status: "monitoring", protocolId: "0x01" })).toHaveLength(1);
    expect(filterEvents(state, { simulation: true })).toHaveLength(0);
  });
});
