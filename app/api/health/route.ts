import { NextResponse } from "next/server";
import { publicConfig } from "@/lib/chain";
import { getEvidenceRepository } from "@/lib/evidence/repository";
import { liveProofSummary, verifiedLiveProof } from "@/lib/live-proof";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let store = "available";
  try {
    await getEvidenceRepository().load();
  } catch (error) {
    store = error instanceof Error ? error.message : "unavailable";
  }
  return NextResponse.json({
    status: store === "available" ? "ready" : "degraded",
    store,
    configuration: {
      originAdapter: Boolean(publicConfig.originAdapter),
      reactiveMonitor: Boolean(publicConfig.reactiveMonitor),
      vault: Boolean(publicConfig.vault),
      model: Boolean(publicConfig.model),
      sequencerFeed: Boolean(publicConfig.sequencerFeed),
      persistentStore: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
    },
    liveProof: liveProofSummary(),
    proof: verifiedLiveProof,
  });
}
