import type { EvidenceEvent } from "@/lib/evidence/types";
import { formatLogit, formatTimestamp } from "@/lib/format";

interface ModelSummary {
  version: string;
  architecture: string;
  recommendedThreshold: string;
  deployedAddress: string | null;
  evaluation: { accuracy: number; false_positive_rate: number; miss_rate: number };
  baseline: { accuracy: number; false_positive_rate: number; miss_rate: number };
}

export function AssessmentRail({ model, event, lastVerified, freshness, state = "ready" }: { model?: ModelSummary; event?: EvidenceEvent; lastVerified: string | null; freshness: string; state?: "loading" | "unavailable" | "ready" }) {
  if (state !== "ready" || !model) {
    const message = state === "loading" ? "Loading model assessment and measured limits…" : "Data unavailable. Model assessment cannot be shown without verified source data.";
    return <aside className="main-panel" aria-labelledby="assessment-heading" aria-busy={state === "loading"}><p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Assessment rail</p><h2 id="assessment-heading" className="mt-1 font-[family-name:var(--font-heading)] text-xl">Model evidence</h2><p className="mt-5 text-sm text-[var(--ink-muted)]">{message}</p></aside>;
  }
  return (
    <aside className="main-panel" aria-labelledby="assessment-heading">
      <p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Assessment rail</p>
      <h2 id="assessment-heading" className="mt-1 font-[family-name:var(--font-heading)] text-xl">Model evidence</h2>
      <dl className="mt-5 space-y-4 text-sm">
        <div><dt className="font-data text-xs text-[var(--ink-muted)]">Version</dt><dd className="mt-1 break-all font-data">{model.version}</dd></div>
        <div><dt className="font-data text-xs text-[var(--ink-muted)]">Architecture</dt><dd>{model.architecture}</dd></div>
        <div><dt className="font-data text-xs text-[var(--ink-muted)]">Latest assessment</dt><dd className="mt-1 font-data text-lg">{event?.model?.inferred ? formatLogit(event.model.logit) : "Warm-up / unavailable"}</dd></div>
        <div><dt className="font-data text-xs text-[var(--ink-muted)]">Protocol threshold</dt><dd>{event?.model?.threshold ? formatLogit(event.model.threshold) : `Not confirmed. Recommended: ${formatLogit(model.recommendedThreshold)}`}</dd></div>
        <div><dt className="font-data text-xs text-[var(--ink-muted)]">Last verified</dt><dd>{lastVerified ? new Date(lastVerified).toLocaleString("en-GB", { timeZone: "UTC" }) : "Unavailable"}</dd></div>
        <div><dt className="font-data text-xs text-[var(--ink-muted)]">Freshness</dt><dd>{freshness}</dd></div>
        {event ? <div><dt className="font-data text-xs text-[var(--ink-muted)]">Evidence updated</dt><dd>{formatTimestamp(event.updatedAt)}</dd></div> : null}
      </dl>
      <div className="context-notice mt-6"><strong>Measured limits</strong><p>Held-out controlled test accuracy {(model.evaluation.accuracy * 100).toFixed(2)}%, false alarms {(model.evaluation.false_positive_rate * 100).toFixed(2)}%, misses {(model.evaluation.miss_rate * 100).toFixed(2)}%.</p><p className="mt-2">The simple baseline scored {(model.baseline.accuracy * 100).toFixed(2)}% and outperformed the network on this split. No real-incident or live-prevention effectiveness is claimed.</p></div>
    </aside>
  );
}
