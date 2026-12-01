import type { EvidenceEvent, StageEvidence } from "@/lib/evidence/types";
import { transactionExplorer } from "@/lib/chain";
import { formatLogit, formatObservedElapsed, formatTimestamp, shortHash } from "@/lib/format";

export function HashEvidence({ stage, label }: { stage: StageEvidence; label: string }) {
  const url = transactionExplorer(stage.chainId, stage.txHash);
  return <div><div className="font-data text-xs text-[var(--ink-muted)]">{label}</div><div className="mt-1 break-all font-data text-sm">{url ? <a className="inline-flex min-h-11 items-center text-[var(--cyan)]" href={url} target="_blank" rel="noreferrer">{shortHash(stage.txHash)} ↗</a> : shortHash(stage.txHash)}</div><div className="mt-1 text-xs text-[var(--ink-muted)]">{stage.blockTimestamp ? `Chain timestamp ${formatTimestamp(stage.blockTimestamp)}` : "Chain timestamp unavailable"}</div></div>;
}

export function StageSummary({ event }: { event: EvidenceEvent }) {
  const stages = [["Origin", event.stages.origin], ["Reactive", event.stages.reactive], ["Destination", event.stages.destination]] as const;
  return <div className="grid grid-cols-1 gap-3 md:grid-cols-3">{stages.map(([label, stage], index) => <div key={label} className="rounded-[12px] border border-[var(--line)] bg-[var(--panel)] p-4"><div className="flex items-center justify-between gap-2"><span className="font-data text-xs uppercase text-[var(--ink-muted)]">0{index + 1} / {label}</span><span className="text-sm">{stage.status}</span></div><div className="mt-4"><HashEvidence stage={stage} label="Transaction" /></div></div>)}</div>;
}

export function EvidenceTrail({ event }: { event: EvidenceEvent }) {
  return (
    <div className="mt-8">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="secondary-surface"><div className="font-data text-xs text-[var(--ink-muted)]">Observed elapsed</div><div className="mt-1 font-data text-lg">{formatObservedElapsed(event.observedElapsedMs)}</div><p className="mt-2 text-xs text-[var(--ink-muted)]">Single observer monotonic clock, only when the same session observed origin and destination.</p></div>
        <div className="secondary-surface"><div className="font-data text-xs text-[var(--ink-muted)]">Model execution</div><div className="mt-1 font-data text-lg">{event.model?.inferred ? formatLogit(event.model.logit) : "Unavailable / safety policy"}</div><p className="mt-2 text-xs text-[var(--ink-muted)]">Threshold {formatLogit(event.model?.threshold)} · model {event.model?.address ?? "unavailable"}</p></div>
      </div>
      <ol data-reveal="trace" className="timeline ml-2 mt-8 space-y-6">
        <li className="relative"><span className="timeline-marker">01</span><h3 className="font-[family-name:var(--font-heading)] text-lg">Origin observation</h3><div className="mt-2"><HashEvidence stage={event.stages.origin} label="Observed origin" /></div><p className="mt-2 text-sm text-[var(--ink-muted)]">Round {event.roundId} · controlled simulation: {event.simulation ? "yes" : "no"}</p></li>
        <li className="relative"><span className="timeline-marker">02</span><h3 className="font-[family-name:var(--font-heading)] text-lg">Reactive inference and request</h3><div className="mt-2"><HashEvidence stage={event.stages.reactive} label="Observed Reactive request" /></div><p className="mt-2 text-sm text-[var(--ink-muted)]">Episode {event.episode} · attempt {event.attempt} · expiry {formatTimestamp(event.expiry)}</p></li>
        <li className="relative"><span className="timeline-marker">03</span><h3 className="font-[family-name:var(--font-heading)] text-lg">Destination outcome</h3><div className="mt-2"><HashEvidence stage={event.stages.destination} label="Confirmed destination" /></div><p className="mt-2 text-sm text-[var(--ink-muted)]">A request is not shown as a pause until this stage is observed.</p></li>
        {event.recovery ? <li className="relative"><span className="timeline-marker">04</span><h3 className="font-[family-name:var(--font-heading)] text-lg">Authorised recovery</h3><div className="mt-2"><HashEvidence stage={event.recovery} label="Confirmed resume" /></div></li> : null}
      </ol>
    </div>
  );
}
