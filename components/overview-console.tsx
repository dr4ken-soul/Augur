"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { EvidenceEvent, Observation } from "@/lib/evidence/types";
import { SignalRibbons } from "./signal-ribbons";
import { StatusLabel } from "./status-label";
import { PriceChart } from "./price-chart";
import { AssessmentRail } from "./assessment-rail";
import { RecentEvidence } from "./recent-evidence";

interface OverviewData {
  status: string;
  observations: Observation[];
  recentEvents: EvidenceEvent[];
  lastVerified: string | null;
  freshness: string;
  model: {
    version: string;
    architecture: string;
    recommendedThreshold: string;
    deployedAddress: string | null;
    evaluation: { accuracy: number; false_positive_rate: number; miss_rate: number };
    baseline: { accuracy: number; false_positive_rate: number; miss_rate: number };
  };
  diagnostics: string[];
  liveProof: string;
}

export function OverviewConsole() {
  const [data, setData] = useState<OverviewData>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/overview", { cache: "no-store" });
      if (!response.ok) throw new Error(`Overview returned ${response.status}`);
      const next = await response.json();
      setData(next);
      setError(undefined);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Data unavailable");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const timeout = setTimeout(() => void load(), 0);
    const interval = setInterval(() => { if (!document.hidden) void load(); }, 30_000);
    return () => { clearTimeout(timeout); clearInterval(interval); };
  }, [load]);
  const status = loading && !data ? "loading" : data?.status ?? "unavailable";
  const viewState = loading && !data ? "loading" : data ? "ready" : "unavailable";
  return (
    <>
      <section className="signal-stage relative isolate -mt-24 min-h-[30rem] overflow-hidden md:min-h-[36rem]">
        <div className="hero-ribbons absolute inset-0"><SignalRibbons /></div>
        <div className="hero-content relative z-10 mx-auto flex min-h-[30rem] max-w-[48rem] flex-col items-center justify-center px-4 text-center md:min-h-[36rem]">
          <p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Augur / signal console</p>
          <h1 className="mt-4 font-[family-name:var(--font-heading)] text-[32px] font-medium leading-[1.12] tracking-[-0.03em] md:text-[48px]">{status === "loading" ? "Loading" : status === "monitoring" ? "Monitoring" : status === "warning" ? "Warning" : status === "action_pending" ? "Action pending" : status === "pause_confirmed" ? "Pause confirmed" : status === "action_unconfirmed" ? "Action unconfirmed" : "Data unavailable"}</h1>
          <div className="mt-4"><StatusLabel status={status} /></div>
          <p className="mt-5 max-w-2xl text-[var(--ink-soft)]">Opt-in oracle protection with real fixed-point inference inside the Reactive workflow. Public evidence never requires a wallet.</p>
          <div className="mt-4 font-data text-xs text-[var(--ink-muted)]" aria-live="polite">{data?.lastVerified ? `Last verified ${new Date(data.lastVerified).toLocaleString("en-GB", { timeZone: "UTC" })}` : "Last verified: unavailable"} · {data?.observations.length ?? 0} observations</div>
          <div className="mt-6 flex flex-wrap justify-center gap-3"><Link className="button-primary" href="/activity">Inspect evidence</Link><Link className="button-secondary" href="/simulation">Simulation</Link></div>
        </div>
      </section>
      <div className="shell py-12 md:py-16 lg:py-20">
        {error ? <div className="context-notice mb-5" role="alert"><strong>Data unavailable</strong><p>{error}</p><button className="button-secondary mt-3" onClick={() => void load()}>Retry</button></div> : null}
        {data?.diagnostics.length ? <div className="context-notice mb-5"><strong>Live integration status</strong><ul className="list-disc pl-5">{data.diagnostics.slice(0, 4).map((diagnostic) => <li key={diagnostic}>{diagnostic}</li>)}</ul><p className="mt-2">{data.liveProof}</p></div> : null}
        <section data-reveal aria-labelledby="instrument-heading">
          <div className="mb-5"><p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Luminous instrument / source-labelled</p><h2 id="instrument-heading" className="mt-1 font-[family-name:var(--font-heading)] text-xl md:text-2xl">Price and evidence, on one time axis</h2></div>
          {data ? <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]"><div className="main-panel min-w-0"><PriceChart observations={data.observations} events={data.recentEvents} onRetry={() => void load()} /></div><AssessmentRail model={data?.model} event={data?.recentEvents[0]} lastVerified={data?.lastVerified ?? null} freshness={data?.freshness ?? "unavailable"} state={viewState} /></div> : <div className="main-panel min-h-[22rem]" aria-label="Loading observed data"><h3 className="font-[family-name:var(--font-heading)] text-xl">Loading observations</h3><p className="mt-3 text-sm text-[var(--ink-muted)]">The source-labelled chart, evidence lane and accessible price table remain unavailable until the source responds.</p></div>}
        </section>
        <div data-reveal className="mt-12 md:mt-16">{<RecentEvidence events={data?.recentEvents ?? []} state={viewState} />}</div>
      </div>
    </>
  );
}
