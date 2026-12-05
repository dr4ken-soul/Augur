import { createPublicClient, http, parseEventLogs, toHex } from "viem";
import { baseSepolia, publicConfig, reactiveLasna } from "@/lib/chain";
import { evidenceAbi } from "@/lib/abi";
import { getEvidenceRepository, type EvidenceRepository } from "./repository";
import {
  applyActionRequest,
  applyObservation,
  applyPause,
  applyResume,
  removeEvidence,
} from "./reducer";
import type { EvidenceState } from "./types";

interface ChainTarget {
  key: "origin" | "reactive" | "destination";
  chainId: number;
  address?: `0x${string}`;
  rpc: string;
}

export interface ReconcileReport {
  scanned: number;
  applied: number;
  errors: string[];
  lastFinalized: Record<string, string>;
}

function targets(): ChainTarget[] {
  return [
    { key: "origin", chainId: publicConfig.chainId, address: publicConfig.originAdapter, rpc: process.env.ORIGIN_RPC_URL ?? publicConfig.originRpc },
    { key: "reactive", chainId: publicConfig.reactiveChainId, address: publicConfig.reactiveMonitor, rpc: process.env.REACTIVE_RPC_URL ?? publicConfig.reactiveRpc },
    { key: "destination", chainId: publicConfig.chainId, address: publicConfig.vault, rpc: process.env.DESTINATION_RPC_URL ?? publicConfig.destinationRpc },
  ];
}

function clientFor(target: ChainTarget) {
  return createPublicClient({
    chain: target.chainId === reactiveLasna.id ? reactiveLasna : baseSepolia,
    transport: http(target.rpc, { timeout: 12_000, retryCount: 1 }),
  });
}

function asUintString(value: unknown) {
  return BigInt(value as string | number | bigint).toString(10);
}

export async function reconcileOnce(
  repository: EvidenceRepository = getEvidenceRepository(),
  observer?: { sessionId: string; monotonicNow: () => number },
): Promise<ReconcileReport> {
  const state: EvidenceState = await repository.load();
  const report: ReconcileReport = { scanned: 0, applied: 0, errors: [], lastFinalized: {} };
  const confirmations = BigInt(process.env.CONFIRMATIONS ?? "12");
  const configuredStart = process.env.INDEX_START_BLOCK ? BigInt(process.env.INDEX_START_BLOCK) : undefined;

  for (const target of targets()) {
    if (!target.address) {
      report.errors.push(`${target.key}: contract address is not configured`);
      continue;
    }
    try {
      const client = clientFor(target);
      const latest = await client.getBlockNumber();
      const finalized = latest > confirmations ? latest - confirmations : 0n;
      report.lastFinalized[target.key] = finalized.toString();
      const cursorKey = `cursor:${target.key}`;
      const previous = state.cursors[cursorKey] ? BigInt(state.cursors[cursorKey]) : undefined;
      const fromBlock = previous !== undefined
        ? previous + 1n
        : configuredStart ?? (finalized > 5000n ? finalized - 5000n : 0n);
      if (fromBlock > finalized) {
        state.cursors[`health:${target.key}`] = JSON.stringify({ status: "current", checkedAt: Date.now(), finalized: finalized.toString() });
        continue;
      }
      const logs = [];
      // Public RPC providers cap a single eth_getLogs range (Base Sepolia nodes
      // commonly cap at 50k blocks), so scan in bounded chunks instead of one
      // wide request that fails outright.
      const MAX_RANGE = 20_000n;
      let cursor = fromBlock;
      while (cursor <= finalized) {
        const end = cursor + MAX_RANGE - 1n > finalized ? finalized : cursor + MAX_RANGE - 1n;
        const chunk = await client.getLogs({ address: target.address, fromBlock: cursor, toBlock: end });
        logs.push(...chunk);
        cursor = end + 1n;
      }
      report.scanned += logs.length;
      const parsed = parseEventLogs({ abi: evidenceAbi, logs, strict: false });
      const blockCache = new Map<string, number>();
      for (const log of parsed) {
        if (!log.transactionHash || log.blockNumber === null || log.logIndex === null) continue;
        const blockKey = log.blockNumber.toString();
        if (!blockCache.has(blockKey)) {
          const block = await client.getBlock({ blockNumber: log.blockNumber });
          blockCache.set(blockKey, Number(block.timestamp));
        }
        const blockTimestamp = blockCache.get(blockKey)!;
        if (log.removed) {
          removeEvidence(state, target.chainId, log.transactionHash);
          continue;
        }
        const monotonic = observer?.monotonicNow();
        if (log.eventName === "Observation" && target.key === "origin") {
          const args = log.args;
          applyObservation(state, {
            chainId: target.chainId,
            txHash: log.transactionHash,
            logIndex: log.logIndex,
            protocolId: args.protocolId!,
            roundId: asUintString(args.roundId),
            price: asUintString(args.answer),
            decimals: Number(args.decimals),
            updatedAt: Number(args.updatedAt),
            observedAt: Number(args.observedAt),
            feedProxy: args.feedProxy!,
            aggregator: args.aggregator!,
            sequencerUp: args.sequencerUp!,
            simulation: args.simulation!,
            sourceHash: args.sourceHash!,
            blockNumber: blockKey,
            blockTimestamp,
            observerSessionId: observer?.sessionId,
            observedMonotonicMs: monotonic,
          });
        } else if (log.eventName === "ActionRequested" && target.key === "reactive") {
          const args = log.args;
          applyActionRequest(state, {
            chainId: target.chainId,
            txHash: log.transactionHash,
            logIndex: log.logIndex,
            protocolId: args.protocolId!,
            requestId: args.requestId!,
            roundId: asUintString(args.roundId),
            originTxHash: toHex(args.originTxHash!, { size: 32 }),
            episode: asUintString(args.episode),
            attempt: Number(args.attempt),
            expiry: Number(args.expiry),
            logit: asUintString(args.logit),
            threshold: asUintString(args.threshold),
            inferred: args.inferred!,
            reason: Number(args.reason),
            model: args.model!,
            blockNumber: blockKey,
            blockTimestamp,
          });
        } else if (log.eventName === "PauseConfirmed" && target.key === "destination") {
          const args = log.args;
          applyPause(state, {
            chainId: target.chainId,
            txHash: log.transactionHash,
            logIndex: log.logIndex,
            protocolId: args.protocolId!,
            requestId: args.requestId!,
            episode: asUintString(args.episode),
            simulation: args.simulation!,
            blockNumber: blockKey,
            blockTimestamp,
            observerSessionId: observer?.sessionId,
            observedMonotonicMs: monotonic,
          });
        } else if (log.eventName === "ResumeConfirmed" && target.key === "destination") {
          const args = log.args;
          applyResume(state, {
            chainId: target.chainId,
            txHash: log.transactionHash,
            logIndex: log.logIndex,
            protocolId: args.protocolId!,
            episode: asUintString(args.episode),
            resumedAt: Number(args.resumedAt),
            blockNumber: blockKey,
            blockTimestamp,
          });
        } else {
          continue;
        }
        report.applied += 1;
      }
      state.cursors[cursorKey] = finalized.toString();
      state.cursors[`health:${target.key}`] = JSON.stringify({ status: "current", checkedAt: Date.now(), finalized: finalized.toString(), logs: logs.length });
    } catch (error) {
      const message = `${target.key}: ${error instanceof Error ? error.message : String(error)}`;
      report.errors.push(message);
      state.cursors[`health:${target.key}`] = JSON.stringify({ status: "unavailable", checkedAt: Date.now(), error: message });
    }
  }
  await repository.save(state);
  return report;
}
