import liveProof from "./live-proof.json";

export const verifiedLiveProof = {
  status: liveProof.status,
  startedAt: liveProof.startedAt,
  finishedAt: liveProof.finishedAt,
  pause: liveProof.pause,
  resume: liveProof.resume,
  contracts: liveProof.contracts,
} as const;

export function liveProofSummary(): string {
  if (verifiedLiveProof.status !== "verified") {
    return "unverified until funded origin, Reactive and destination transactions are observed";
  }
  return `verified: origin-to-Reactive pause and destination recovery completed at ${verifiedLiveProof.finishedAt}`;
}
