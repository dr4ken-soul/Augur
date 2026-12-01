"use client";

import { useState } from "react";
import { publicConfig } from "@/lib/chain";
import { ManagementWorkspace } from "./management-workspace";

const nodes = [
  { id: "protocol", label: "Protocol", title: "Compatibility and deliberate opt-in", description: "Use a compatible vault or adapter with explicit protective authority. Third-party protocols are never assumed compatible or modified without their own integration.", detail: "Confirm the destination vault exposes guarded pause and manual resume, separate configuration and recovery roles, and an explicit fallback choice. Augur cannot act without a granted role." },
  { id: "monitor", label: "Monitor", title: "Origin and Reactive connection", description: "Choose the verified feed event or the explicitly triggered normalising adapter, then configure the shared model version and protocol policy on Lasna.", detail: "The Base Sepolia ETH/USD proxy is verified, but usable direct event cadence is not assumed. Augur's operator-called adapter records proxy, aggregator, decimals, timestamps and sequencer evidence. The reactive contract performs the actual fixed-point model inference." },
  { id: "destination", label: "Destination", title: "Authenticated callback and recovery", description: "Deploy the callback receiver against the official chain proxy and the exact Reactive sender, then fund both execution paths and verify receipts.", detail: "The destination checks both the official callback proxy and the injected reactive contract address. Request IDs, episodes and expiry reject replay and late recovery callbacks. Manual resume is a separate role and transaction." },
] as const;

export function IntegrateConsole() {
  const [selected, setSelected] = useState<typeof nodes[number]["id"]>("protocol");
  const current = nodes.find((node) => node.id === selected)!;
  return (
    <div className="shell py-12 md:py-16 lg:py-20">
      <p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Integration field guide</p>
      <h1 className="mt-2 font-[family-name:var(--font-heading)] text-[28px] leading-[1.16] md:text-[36px]">Integrate</h1>
      <p className="mt-3 max-w-3xl text-[var(--ink-soft)]">Inspect compatibility, select a connection path, verify the actual interfaces, then manage only the roles held by the connected account. Public guidance never requires a wallet.</p>
      <div data-reveal className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-labelledby="path-heading"><h2 id="path-heading" className="font-[family-name:var(--font-heading)] text-xl">Selectable connection path</h2><div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">{nodes.map((node, index) => <button key={node.id} className={`min-h-11 rounded-[12px] border p-4 text-left ${selected === node.id ? "border-[var(--cyan)] bg-[var(--raised)]" : "border-[var(--line)] bg-[var(--panel)]"}`} aria-pressed={selected === node.id} onClick={() => setSelected(node.id)}><span className="font-data text-xs text-[var(--ink-muted)]">0{index + 1}</span><strong className="mt-2 block">{node.label}</strong><span className="mt-2 block text-xs text-[var(--ink-muted)]">{index < 2 ? "Connects to next stage" : "Confirms outcome"}</span></button>)}</div><details className="context-notice mt-4"><summary className="min-h-11 cursor-pointer font-medium">Read the linear integration guide</summary><ol className="mt-3 list-decimal space-y-3 pl-5 text-sm">{nodes.map((node) => <li key={node.id}><strong>{node.title}.</strong> {node.description}</li>)}</ol></details></section>
        <section className="main-panel" aria-labelledby="connection-detail"><p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Selected path / {current.label}</p><h2 id="connection-detail" className="mt-2 font-[family-name:var(--font-heading)] text-xl">{current.title}</h2><p className="mt-3 text-sm text-[var(--ink-soft)]">{current.description}</p><p className="mt-3 text-sm text-[var(--ink-soft)]">{current.detail}</p><div className="context-notice mt-5"><strong>Verified configuration</strong><dl className="mt-2 space-y-2 text-xs"><div><dt className="text-[var(--ink-muted)]">Origin adapter</dt><dd className="break-all font-data">{publicConfig.originAdapter ?? "Not configured"}</dd></div><div><dt className="text-[var(--ink-muted)]">Reactive monitor</dt><dd className="break-all font-data">{publicConfig.reactiveMonitor ?? "Not configured"}</dd></div><div><dt className="text-[var(--ink-muted)]">Callback adapter</dt><dd className="break-all font-data">{publicConfig.callbackAdapter ?? "Not configured"}</dd></div></dl></div></section>
      </div>
      <div className="context-notice mt-6"><strong>Evidence and limits</strong><p>Interfaces in the repository are the implementation source. No universal third-party ABI, live address, model accuracy, callback acknowledgement or latency is claimed without observed evidence. See the measured model artifact for the held-out baseline comparison and the absence of real-incident evaluation.</p><div className="mt-3 flex flex-wrap gap-3"><a className="button-secondary" href="https://dev.reactive.network/reactive-contracts" target="_blank" rel="noreferrer">Reactive contract docs</a><a className="button-secondary" href="https://dev.reactive.network/callback-contracts" target="_blank" rel="noreferrer">Callback authentication docs</a><a className="button-secondary" href="/api/network-preflight" target="_blank" rel="noreferrer">Live network preflight</a><a className="button-secondary" href="https://github.com/dr4ken-soul/Augur" target="_blank" rel="noreferrer">Verified source</a></div></div>
      <ManagementWorkspace />
    </div>
  );
}
