import { NextResponse } from "next/server";
import { createPublicClient, http } from "viem";
import { baseSepolia, publicConfig } from "@/lib/chain";
import { feedAbi } from "@/lib/abi";
import { DEFAULT_PROTOCOL_ID, SEQUENCER_GRACE_PERIOD_SECONDS } from "@/lib/constants";
import { getEvidenceRepository } from "@/lib/evidence/repository";
import { liveProofSummary, verifiedLiveProof } from "@/lib/live-proof";
import type { Observation } from "@/lib/evidence/types";
import modelArtifact from "@/model/artifacts/model-v1.json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function directFeedObservation(): Promise<{ observation?: Observation; error?: string }> {
  if (!publicConfig.feedProxy) return { error: "Feed proxy is not configured" };
  try {
    const client = createPublicClient({ chain: baseSepolia, transport: http(process.env.ORIGIN_RPC_URL ?? publicConfig.originRpc, { timeout: 9000, retryCount: 1 }) });
    const [round, decimals, aggregator] = await Promise.all([
      client.readContract({ address: publicConfig.feedProxy, abi: feedAbi, functionName: "latestRoundData" }),
      client.readContract({ address: publicConfig.feedProxy, abi: feedAbi, functionName: "decimals" }),
      client.readContract({ address: publicConfig.feedProxy, abi: feedAbi, functionName: "aggregator" }),
    ]);
    const [roundId, answer, , updatedAt, answeredInRound] = round;
    if (answer <= 0n || updatedAt === 0n || answeredInRound !== roundId) {
      return { error: "Feed returned an invalid round" };
    }
    let sequencerUp = false;
    if (publicConfig.sequencerFeed) {
      const sequencerRound = await client.readContract({ address: publicConfig.sequencerFeed, abi: feedAbi, functionName: "latestRoundData" });
      sequencerUp = sequencerRound[1] === 0n && Number(sequencerRound[3]) + SEQUENCER_GRACE_PERIOD_SECONDS <= Math.floor(Date.now() / 1000);
    }
    const now = Math.floor(Date.now() / 1000);
    return {
      observation: {
        id: `proxy-read:${roundId.toString()}`,
        chainId: publicConfig.chainId,
        txHash: "",
        logIndex: -1,
        protocolId: DEFAULT_PROTOCOL_ID,
        roundId: roundId.toString(),
        price: answer.toString(),
        decimals: Number(decimals),
        updatedAt: Number(updatedAt),
        observedAt: now,
        feedProxy: publicConfig.feedProxy,
        aggregator,
        sequencerUp,
        simulation: false,
        sourceHash: "",
        directRead: true,
        blockNumber: "0",
        blockTimestamp: now,
      },
    };
  } catch (error) {
    return { error: `Feed read failed: ${error instanceof Error ? error.message : String(error)}` };
  }
}

export async function GET() {
  const repository = getEvidenceRepository();
  const diagnostics: string[] = [];
  let stored: Awaited<ReturnType<typeof repository.listObservations>> = [];
  let events: Awaited<ReturnType<typeof repository.listEvents>>["items"] = [];
  let indexerHealth: Record<string, string> = {};
  try {
    const state = await repository.load();
    stored = state.observations.slice(0, 200);
    events = state.events.slice(0, 4);
    indexerHealth = state.cursors;
  } catch (error) {
    diagnostics.push(error instanceof Error ? error.message : "Evidence store is unavailable");
  }
  const direct = await directFeedObservation();
  if (direct.error) diagnostics.push(direct.error);
  const observations = [...stored];
  if (direct.observation) {
    observations.unshift(direct.observation);
  }
  const unique = observations.filter((observation, index, all) =>
    all.findIndex((candidate) => candidate.chainId === observation.chainId && candidate.roundId === observation.roundId && candidate.price === observation.price) === index,
  );
  const latestEvent = events[0];
  const latest = unique[0];
  const staleAfter = process.env.EXPECTED_FEED_HEARTBEAT_SECONDS ? Number(process.env.EXPECTED_FEED_HEARTBEAT_SECONDS) : undefined;
  const stale = latest && staleAfter ? Math.floor(Date.now() / 1000) - latest.updatedAt > staleAfter : false;
  let status = "unavailable";
  if (latestEvent?.status && latestEvent.status !== "monitoring") status = latestEvent.status;
  else if (latest && (stale || !latest.sequencerUp)) status = "warning";
  else if (latest) status = "monitoring";
  if (!publicConfig.sequencerFeed) diagnostics.push("No Base Sepolia sequencer uptime feed is configured; sequencer status is unavailable");
  return NextResponse.json({
    status,
    observations: unique,
    recentEvents: events,
    lastVerified: latest ? new Date(latest.observedAt * 1000).toISOString() : null,
    freshness: staleAfter ? (stale ? "stale" : "within configured heartbeat") : "feed cadence unverified",
    model: {
      version: modelArtifact.model_version,
      architecture: modelArtifact.architecture,
      recommendedThreshold: modelArtifact.recommended_threshold.toString(),
      evaluation: modelArtifact.test,
      baseline: modelArtifact.baseline.test,
      deployedAddress: publicConfig.model ?? null,
    },
    configuration: {
      originAdapter: Boolean(publicConfig.originAdapter),
      reactiveMonitor: Boolean(publicConfig.reactiveMonitor),
      callbackAdapter: Boolean(publicConfig.callbackAdapter),
      vault: Boolean(publicConfig.vault),
      model: Boolean(publicConfig.model),
      sequencerFeed: Boolean(publicConfig.sequencerFeed),
    },
    diagnostics,
    indexerHealth,
    liveProof: liveProofSummary(),
    proof: verifiedLiveProof,
  });
}
