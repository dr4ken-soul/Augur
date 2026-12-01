"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { EvidenceEvent } from "@/lib/evidence/types";
import { formatLogit, formatTimestamp, shortHash } from "@/lib/format";
import { MaterialIcon } from "./material-icon";
import { StatusLabel } from "./status-label";
import { StageSummary } from "./evidence-stages";

function EventPreview({ event, onClose }: { event: EvidenceEvent; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = () => Array.from(panel.current?.querySelectorAll<HTMLElement>('a,button:not([disabled])') ?? []);
    focusable()[0]?.focus();
    const keydown = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === "Escape") onClose();
      if (keyboardEvent.key === "Tab") {
        const items = focusable(), first = items[0], last = items.at(-1);
        if (keyboardEvent.shiftKey && document.activeElement === first) { keyboardEvent.preventDefault(); last?.focus(); }
        else if (!keyboardEvent.shiftKey && document.activeElement === last) { keyboardEvent.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener("keydown", keydown);
    return () => { document.body.style.overflow = previous; document.removeEventListener("keydown", keydown); };
  }, [onClose]);
  return (
    <><button className="modal-backdrop" aria-label="Close event preview" onClick={onClose} /><div ref={panel} role="dialog" aria-modal="true" aria-labelledby="preview-heading" className="modal-panel p-5 md:p-6"><div className="flex items-start justify-between gap-3"><div><p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Event preview</p><h2 id="preview-heading" className="mt-1 font-[family-name:var(--font-heading)] text-2xl">Episode {event.episode}</h2></div><button className="button-secondary" onClick={onClose}><MaterialIcon name="close" />Close</button></div><div className="mt-4"><StatusLabel status={event.status} /></div><dl className="mt-6 space-y-4 text-sm"><div><dt className="font-data text-xs text-[var(--ink-muted)]">Request</dt><dd className="break-all font-data">{event.requestId}</dd></div><div><dt className="font-data text-xs text-[var(--ink-muted)]">Model logit</dt><dd className="font-data">{formatLogit(event.model?.logit)}</dd></div><div><dt className="font-data text-xs text-[var(--ink-muted)]">Last evidence</dt><dd>{formatTimestamp(event.updatedAt)}</dd></div><div><dt className="font-data text-xs text-[var(--ink-muted)]">Origin hash</dt><dd className="break-all font-data">{shortHash(event.originTxHash)}</dd></div></dl><div className="mt-6"><StageSummary event={event} /></div><Link className="button-primary mt-6 w-full" href={`/activity/${encodeURIComponent(event.id)}`}>View full trace</Link></div></>
  );
}

export function ActivityBrowser() {
  const [status, setStatus] = useState("");
  const [protocolId, setProtocolId] = useState("");
  const [simulation, setSimulation] = useState("");
  const [items, setItems] = useState<EvidenceEvent[]>([]);
  const [nextCursor, setNextCursor] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [selected, setSelected] = useState<EvidenceEvent>();
  const lastTrigger = useRef<HTMLButtonElement>(null);
  const load = useCallback(async (cursor?: string, append = false) => {
    setLoading(true); setError(undefined);
    try {
      const query = new URLSearchParams({ limit: "12" });
      if (status) query.set("status", status);
      if (protocolId) query.set("protocolId", protocolId);
      if (simulation) query.set("simulation", simulation);
      if (cursor) query.set("cursor", cursor);
      const response = await fetch(`/api/events?${query}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? `Activity returned ${response.status}`);
      setItems((current) => append ? [...current, ...data.items] : data.items);
      setNextCursor(data.nextCursor);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Activity unavailable"); }
    finally { setLoading(false); }
  }, [status, protocolId, simulation]);
  useEffect(() => {
    const timeout = setTimeout(() => void load(), 0);
    return () => clearTimeout(timeout);
  }, [load]);
  function reset() { setStatus(""); setProtocolId(""); setSimulation(""); }
  function closePreview() { setSelected(undefined); lastTrigger.current?.focus(); }
  return (
    <div className="shell py-12 md:py-16 lg:py-20">
      <p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Connected event trail</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-[family-name:var(--font-heading)] text-[28px] leading-[1.16] md:text-[36px]">Activity</h1><p className="mt-2 max-w-2xl text-[var(--ink-soft)]">Filter indexed fields, inspect a preview, then open one canonical trace. Pending and unavailable stages never appear confirmed.</p></div><Link className="button-secondary" href="/">Overview</Link></div>
      <form data-reveal className="main-panel mt-8" onSubmit={(event) => { event.preventDefault(); void load(); }} aria-label="Activity filters">
        <div className="flex flex-wrap items-end gap-3">
          <div><label className="field-label" htmlFor="status-filter">Status</label><select id="status-filter" className="input min-w-44" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option><option value="monitoring">Monitoring</option><option value="warning">Warning</option><option value="action_pending">Action pending</option><option value="pause_confirmed">Pause confirmed</option><option value="action_unconfirmed">Action unconfirmed</option></select></div>
          <div className="min-w-56 flex-1"><label className="field-label" htmlFor="protocol-filter">Protocol ID</label><input id="protocol-filter" className="input" value={protocolId} onChange={(event) => setProtocolId(event.target.value)} placeholder="0x…" /></div>
          <div><label className="field-label" htmlFor="simulation-filter">Evidence type</label><select id="simulation-filter" className="input min-w-44" value={simulation} onChange={(event) => setSimulation(event.target.value)}><option value="">All evidence</option><option value="false">Live observations</option><option value="true">Controlled simulations</option></select></div>
          <button className="button-secondary" type="button" onClick={reset}>Reset filters</button>
        </div>
      </form>
      {error ? <div className="context-notice mt-5" role="alert"><strong>Data unavailable</strong><p>{error}</p><button className="button-secondary mt-3" onClick={() => void load()}>Retry</button></div> : null}
      <section data-reveal className="mt-8" aria-labelledby="event-list-heading" aria-busy={loading}><h2 id="event-list-heading" className="sr-only">Indexed events</h2>
        {!loading && !items.length && !error ? <div className="main-panel text-center"><h3 className="font-[family-name:var(--font-heading)] text-xl">No matching events</h3><p className="mt-2 text-sm text-[var(--ink-muted)]">Try resetting the filters or wait for the observer to reconcile new evidence.</p><button className="button-secondary mt-4" onClick={reset}>Reset filters</button></div> : null}
        <div className="space-y-0">{items.map((event) => <article key={event.id} className="relative min-h-11 border-b border-[var(--line)] py-4 pl-6"><span className="timeline-marker">{event.episode}</span><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-3"><StatusLabel status={event.status} /><span className="font-data text-xs text-[var(--ink-muted)]">{formatTimestamp(event.updatedAt)}</span>{event.simulation ? <span className="text-xs text-[var(--amber)]">Controlled simulation</span> : null}</div><h3 className="mt-3 break-all font-data text-sm">{shortHash(event.requestId)}</h3><p className="mt-1 text-sm text-[var(--ink-muted)]">Round {event.roundId} · attempt {event.attempt} · logit {formatLogit(event.model?.logit)}</p></div><button ref={lastTrigger} className="button-secondary" onClick={() => setSelected(event)}>Preview</button></div></article>)}</div>
      </section>
      {nextCursor ? <button className="button-secondary mt-6" disabled={loading} onClick={() => void load(nextCursor, true)}>{loading ? "Loading…" : "Load older events"}</button> : null}
      {selected ? <EventPreview event={selected} onClose={closePreview} /> : null}
    </div>
  );
}
