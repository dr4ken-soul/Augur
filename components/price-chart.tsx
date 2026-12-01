"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { buildChartModel } from "@/lib/chart";
import { formatPrice, formatTimestamp, shortHash } from "@/lib/format";
import type { EvidenceEvent, Observation } from "@/lib/evidence/types";

export function PriceChart({ observations, events, onRetry }: { observations: Observation[]; events: EvidenceEvent[]; onRetry: () => void }) {
  const model = useMemo(() => buildChartModel(observations), [observations]);
  const [selectedId, setSelectedId] = useState<string>();
  const effectiveSelectedId = model.points.some((point) => point.observation.id === selectedId) ? selectedId : model.points.at(-1)?.observation.id;
  const selected = model.points.find((point) => point.observation.id === effectiveSelectedId)?.observation;
  const linkedEvent = selected ? events.find((event) => event.originTxHash && event.originTxHash === selected.txHash) : undefined;
  if (!model.points.length) {
    return <div className="flex min-h-[18rem] flex-col items-center justify-center rounded-[14px] bg-[var(--bg-base)] p-6 text-center md:min-h-[22rem]"><h3 className="font-[family-name:var(--font-heading)] text-xl">No observations available</h3><p className="mt-2 max-w-md text-sm text-[var(--ink-muted)]">The chart will not draw a flat line or substitute simulated prices for missing evidence.</p><button className="button-secondary mt-5" onClick={onRetry}>Retry data source</button></div>;
  }
  const minTime = model.points[0].observation.updatedAt;
  const maxTime = model.points.at(-1)!.observation.updatedAt;
  return (
    <div>
      <div className="relative min-h-[18rem] overflow-hidden rounded-[14px] bg-[var(--bg-base)] p-2 md:min-h-[22rem]">
        <svg viewBox="0 0 800 300" className="h-full min-h-[16rem] w-full md:min-h-[20rem]" role="img" aria-label="Observed price chart with time-aligned evidence">
          {model.yTicks.map((tick, index) => {
            const y = model.padding.top + (index * (300 - model.padding.top - model.padding.bottom)) / 3;
            return <g key={tick}><line className="chart-grid" x1={model.padding.left} x2={780} y1={y} y2={y} /><text x={8} y={y + 4} fill="var(--ink-muted)" fontSize={11} fontFamily="var(--font-data)">{tick.toLocaleString("en-US", { maximumFractionDigits: 4 })}</text></g>;
          })}
          {model.xTicks.map((tick) => <text key={tick} x={model.padding.left + ((tick - minTime) / Math.max(1, maxTime - minTime)) * (800 - model.padding.left - model.padding.right)} y={286} textAnchor="middle" fill="var(--ink-muted)" fontSize={10} fontFamily="var(--font-data)">{new Date(tick * 1000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })}</text>)}
          {model.segments.map((segment, index) => segment.length > 1 ? <path key={index} className="chart-line" d={segment.map((point, pointIndex) => `${pointIndex ? "L" : "M"}${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(" ")} /> : null)}
          {model.points.map((point) => <circle key={point.observation.id} className="chart-point" cx={point.x} cy={point.y} r={point.observation.id === effectiveSelectedId ? 4 : 2.5} data-simulation={point.observation.simulation} />)}
        </svg>
        <div className="absolute left-3 top-3 font-data text-xs text-[var(--ink-muted)]">USD / observed value</div>
      </div>
      <div className="relative mt-4 min-h-11 border-t border-[var(--line)] pt-3" aria-label="Evidence lane">
        <span className="font-data text-xs text-[var(--ink-muted)]">Evidence</span>
        <div className="relative ml-20 -mt-5 h-11">
          {model.points.map((point) => <button key={point.observation.id} className="evidence-button" style={{ left: `${(point.x / 800) * 100}%` }} data-simulation={point.observation.simulation} data-selected={point.observation.id === effectiveSelectedId} aria-label={`Select round ${point.observation.roundId}, ${formatPrice(point.observation.price, point.observation.decimals)} at ${formatTimestamp(point.observation.updatedAt)}${point.observation.simulation ? ", controlled simulation" : ""}`} onClick={() => setSelectedId(point.observation.id)} />)}
        </div>
      </div>
      {selected ? <div className="secondary-surface mt-3" aria-live="polite"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="font-data text-xs text-[var(--ink-muted)]">Round {selected.roundId} · {selected.directRead ? "verified proxy read" : "observed event"}{selected.simulation ? " · controlled simulation" : ""}</div><div className="mt-1 font-data text-lg">{formatPrice(selected.price, selected.decimals)} <span className="text-sm text-[var(--ink-muted)]">USD</span></div><div className="mt-1 text-sm text-[var(--ink-soft)]">Source updated {formatTimestamp(selected.updatedAt)}</div><div className="font-data text-xs text-[var(--ink-muted)]">Origin tx {shortHash(selected.txHash)}</div></div>{linkedEvent ? <Link className="button-secondary" href={`/activity/${encodeURIComponent(linkedEvent.id)}`}>View full trace</Link> : null}</div></div> : null}
      <details className="mt-4"><summary className="min-h-11 cursor-pointer text-sm text-[var(--cyan)]">Accessible price table</summary><div className="table-scroll mt-2"><table><thead><tr><th>Round</th><th>Price</th><th>Source time</th><th>Evidence</th></tr></thead><tbody>{model.points.map(({ observation }) => <tr key={observation.id}><td>{observation.roundId}</td><td>{formatPrice(observation.price, observation.decimals)}</td><td>{formatTimestamp(observation.updatedAt)}</td><td>{observation.directRead ? "Proxy read" : shortHash(observation.txHash)}{observation.simulation ? ", simulation" : ""}</td></tr>)}</tbody></table></div></details>
    </div>
  );
}
