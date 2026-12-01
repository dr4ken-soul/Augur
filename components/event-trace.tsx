"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { EvidenceEvent } from "@/lib/evidence/types";
import { EvidenceTrail, StageSummary } from "./evidence-stages";
import { StatusLabel } from "./status-label";

export function EventTrace() {
  const params = useParams<{ event: string }>();
  const id = Array.isArray(params.event) ? params.event[0] : params.event;
  const [event, setEvent] = useState<EvidenceEvent>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/events/${encodeURIComponent(id)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? `Trace returned ${response.status}`);
      setEvent(data); setError(undefined);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Trace unavailable"); setEvent(undefined); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => {
    const timeout = setTimeout(() => void load(), 0);
    return () => clearTimeout(timeout);
  }, [load]);
  return (
    <div className="shell py-12 md:py-16">
      <Link href="/activity" className="button-secondary">← Activity</Link>
      {loading ? <div className="main-panel mt-6 min-h-64 animate-pulse" aria-label="Loading trace" /> : error ? <div className="context-notice mt-6" role="alert"><strong>Action unconfirmed</strong><p>{error}</p><button className="button-secondary mt-3" onClick={() => void load()}>Retry</button></div> : event ? <div className="mt-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Shareable evidence trace</p><h1 className="mt-2 break-all font-[family-name:var(--font-heading)] text-[28px] leading-[1.16] md:text-[36px]">Episode {event.episode}</h1><p className="mt-2 break-all font-data text-sm text-[var(--ink-muted)]">{event.requestId}</p></div><StatusLabel status={event.status} /></div><div className="mt-8"><StageSummary event={event} /></div><EvidenceTrail event={event} /></div> : null}
    </div>
  );
}
