import Link from "next/link";
import type { EvidenceEvent } from "@/lib/evidence/types";
import { formatLogit, formatTimestamp, shortHash } from "@/lib/format";
import { StatusLabel } from "./status-label";

export function RecentEvidence({ events, state = "ready" }: { events: EvidenceEvent[]; state?: "loading" | "unavailable" | "ready" }) {
  if (state !== "ready") {
    const message = state === "loading" ? "Loading indexed requests and destination evidence…" : "Data unavailable. Recent evidence cannot be shown until the source responds.";
    return <section className="main-panel" aria-busy={state === "loading"}><h2 className="font-[family-name:var(--font-heading)] text-xl">Recent evidence</h2><p className="mt-3 text-sm text-[var(--ink-muted)]">{message}</p></section>;
  }
  if (!events.length) return <section className="main-panel"><h2 className="font-[family-name:var(--font-heading)] text-xl">Recent evidence</h2><p className="mt-3 text-sm text-[var(--ink-muted)]">No observations available. Indexed requests and destination confirmations will appear here without fabricated entries.</p><Link className="button-secondary mt-4" href="/activity">Open Activity</Link></section>;
  const [spotlight, ...trail] = events;
  return (
    <section aria-labelledby="recent-heading">
      <div className="mb-4 flex items-end justify-between gap-3"><div><p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Latest relevant indexed request</p><h2 id="recent-heading" className="mt-1 font-[family-name:var(--font-heading)] text-xl md:text-2xl">Recent evidence</h2></div><Link className="button-secondary" href="/activity">Activity</Link></div>
      <Link href={`/activity/${encodeURIComponent(spotlight.id)}`} className="block rounded-[18px] border border-[var(--line-strong)] bg-[var(--raised)] p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><StatusLabel status={spotlight.status} /><span className="font-data text-xs text-[var(--ink-muted)]">Episode {spotlight.episode} · attempt {spotlight.attempt}</span></div>
        <div className="mt-5 grid gap-4 md:grid-cols-3"><div><div className="font-data text-xs text-[var(--ink-muted)]">Request</div><div className="mt-1 break-all font-data text-sm">{shortHash(spotlight.requestId)}</div></div><div><div className="font-data text-xs text-[var(--ink-muted)]">Model logit</div><div className="mt-1 font-data text-lg">{formatLogit(spotlight.model?.logit)}</div></div><div><div className="font-data text-xs text-[var(--ink-muted)]">Last evidence</div><div className="mt-1 text-sm">{formatTimestamp(spotlight.updatedAt)}</div></div></div>
        <span className="button-primary mt-5">View full trace</span>
      </Link>
      {trail.length ? <div className="timeline ml-2 mt-6 space-y-4">{trail.map((event) => <Link key={event.id} href={`/activity/${encodeURIComponent(event.id)}`} className="relative block min-h-11 py-2"><span className="timeline-marker">{event.episode}</span><div className="flex flex-wrap items-center justify-between gap-2"><StatusLabel status={event.status} /><span className="font-data text-xs text-[var(--ink-muted)]">{formatTimestamp(event.updatedAt)}</span></div><div className="mt-2 font-data text-sm">{shortHash(event.requestId)}</div></Link>)}</div> : null}
    </section>
  );
}
