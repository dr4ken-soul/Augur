import { mkdir, writeFile } from "node:fs/promises";

const requestId = `0x${"11".repeat(32)}`;
const originTx = `0x${"aa".repeat(32)}`;
const reactiveTx = `0x${"bb".repeat(32)}`;
const destinationTx = `0x${"cc".repeat(32)}`;

export default async function setup() {
  await mkdir(".augur-data", { recursive: true });
  const state = {
    version: 1,
    cursors: {},
    observations: [{
      id: `84532:${originTx}:0`, chainId: 84532, txHash: originTx, logIndex: 0, protocolId: `0x${"00".repeat(31)}01`, roundId: "7", price: "200000000000", decimals: 8, updatedAt: 1_700_000_000, observedAt: 1_700_000_001, feedProxy: `0x${"12".repeat(20)}`, aggregator: `0x${"34".repeat(20)}`, sequencerUp: true, simulation: false, sourceHash: `0x${"56".repeat(32)}`, blockNumber: "100", blockTimestamp: 1_700_000_001,
    }],
    events: [{
      id: requestId, protocolId: `0x${"00".repeat(31)}01`, requestId, roundId: "7", originTxHash: originTx, episode: "1", attempt: 0, expiry: 1_700_003_600, status: "pause_confirmed", simulation: false,
      stages: {
        origin: { status: "observed", chainId: 84532, txHash: originTx, blockNumber: "100", blockTimestamp: 1_700_000_001 },
        reactive: { status: "observed", chainId: 5318007, txHash: reactiveTx, blockNumber: "200", blockTimestamp: 1_700_000_002 },
        destination: { status: "observed", chainId: 84532, txHash: destinationTx, blockNumber: "300", blockTimestamp: 1_700_000_004 },
      },
      model: { address: `0x${"78".repeat(20)}`, logit: "1200000", threshold: "1000000", inferred: true },
      updatedAt: 1_700_000_004,
    }],
  };
  await writeFile(".augur-data/events.json", JSON.stringify(state, null, 2), { mode: 0o600 });
}
