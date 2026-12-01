"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAccount, useReadContract, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { keccak256, parseUnits, toBytes } from "viem";
import { baseSepolia, publicConfig, transactionExplorer } from "@/lib/chain";
import { originAdapterAbi } from "@/lib/abi";
import { DEFAULT_PROTOCOL_ID } from "@/lib/constants";
import { MaterialIcon } from "./material-icon";
import { WalletButton } from "./wallet-button";

const stages = [
  { id: "understand", label: "Understand", text: "Scope and exclusions" },
  { id: "prepare", label: "Prepare", text: "Network, role and funding" },
  { id: "run", label: "Run", text: "Explicit wallet approval" },
  { id: "verify", label: "Verify", text: "Actual transaction outcomes" },
] as const;
type Stage = typeof stages[number]["id"];

export function SimulationWorkbench() {
  const [active, setActive] = useState<Stage>("understand");
  const [mode, setMode] = useState<"live" | "simulation">("simulation");
  const [answer, setAnswer] = useState("");
  const [gap, setGap] = useState("0");
  const { address, chain } = useAccount();
  const { switchChain, isPending: switching } = useSwitchChain();
  const { writeContract, data: hash, error: writeError, isPending } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });
  const operatorRole = useMemo(() => keccak256(toBytes("OPERATOR_ROLE")), []);
  const simulationRole = useMemo(() => keccak256(toBytes("SIMULATION_ROLE")), []);
  const roleQuery = (role: `0x${string}`) => ({
    address: publicConfig.originAdapter,
    abi: originAdapterAbi,
    functionName: "hasRole" as const,
    args: [role, address ?? "0x0000000000000000000000000000000000000000"] as const,
    chainId: baseSepolia.id,
    query: { enabled: Boolean(publicConfig.originAdapter && address) },
  });
  const operator = useReadContract(roleQuery(operatorRole));
  const simulator = useReadContract(roleQuery(simulationRole));
  const wrongNetwork = Boolean(address && chain?.id !== baseSepolia.id);
  const requiredRole = mode === "live" ? operator.data : simulator.data;
  const prerequisites = Boolean(publicConfig.originAdapter && address && !wrongNetwork && requiredRole);
  const explorer = transactionExplorer(baseSepolia.id, hash);

  function submit() {
    if (!publicConfig.originAdapter || !prerequisites) return;
    if (mode === "live") {
      writeContract({ address: publicConfig.originAdapter, abi: originAdapterAbi, functionName: "publishLatest", args: [DEFAULT_PROTOCOL_ID], chainId: baseSepolia.id });
    } else {
      const now = BigInt(Math.floor(Date.now() / 1000));
      writeContract({ address: publicConfig.originAdapter, abi: originAdapterAbi, functionName: "publishSimulation", args: [DEFAULT_PROTOCOL_ID, parseUnits(answer || "0", 8), now, BigInt(gap || "0")], chainId: baseSepolia.id });
    }
  }

  return (
    <div className="shell py-12 md:py-16 lg:py-20">
      <p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Guided testnet workbench</p>
      <h1 className="mt-2 font-[family-name:var(--font-heading)] text-[28px] leading-[1.16] md:text-[36px]">Simulation</h1>
      <p className="mt-3 max-w-3xl text-[var(--ink-soft)]">Run an explicitly labelled controlled input or publish a verified feed observation. Both paths require a real wallet transaction. Neither path is presented as a confirmed pause until destination evidence exists.</p>
      <div data-reveal className="mt-8 grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <ol className="flex flex-col gap-2 border-l border-[var(--line)] pl-4">{stages.map((stage, index) => <li key={stage.id}><button className={`flex min-h-11 w-full items-start gap-3 rounded-[10px] p-2 text-left ${active === stage.id ? "bg-[var(--raised)] text-[var(--cyan)]" : ""}`} aria-current={active === stage.id ? "step" : undefined} onClick={() => setActive(stage.id)}><span className="font-data text-xs">0{index + 1}</span><span><strong className="block text-sm">{stage.label}</strong><span className="text-xs text-[var(--ink-muted)]">{stage.text}</span></span></button></li>)}</ol>
        <section className="min-w-0 rounded-[18px] border border-[var(--line)] bg-[var(--panel)] p-5 md:p-6" aria-live="polite">
          {active === "understand" ? <div><h2 className="font-[family-name:var(--font-heading)] text-xl">Understand the proof boundary</h2><div className="mt-5 space-y-4 text-sm text-[var(--ink-soft)]"><p><strong className="text-[var(--ink)]">Live observation:</strong> an authorised operator calls the origin adapter, which reads the actual Chainlink proxy and records its current aggregator, decimals, timestamps and sequencer evidence.</p><p><strong className="text-[var(--ink)]">Controlled simulation:</strong> your answer and timing are explicitly marked as simulation in the origin event, Reactive request and destination result. It is not historical evidence or a real incident.</p><p><strong className="text-[var(--ink)]">Excluded claims:</strong> no latency, prevention, model accuracy or safe state is inferred from a request. The observer must see the destination result.</p></div><div className="context-notice mt-6"><strong>Network and cost</strong><p>Base Sepolia origin and destination, Reactive Lasna inference. Wallet gas is estimated by your wallet. Reactive and callback recipients also require separate native-token funding and can stop when in debt.</p></div><button className="button-primary mt-6" onClick={() => setActive("prepare")}>Prepare</button></div> : null}
          {active === "prepare" ? <div><h2 className="font-[family-name:var(--font-heading)] text-xl">Prepare the actual connection</h2><dl className="mt-5 space-y-4 text-sm"><div><dt className="font-data text-xs text-[var(--ink-muted)]">Origin adapter</dt><dd className="break-all font-data">{publicConfig.originAdapter ?? "Not configured"}</dd></div><div><dt className="font-data text-xs text-[var(--ink-muted)]">Wallet</dt><dd>{address ?? "Not connected"}</dd></div><div><dt className="font-data text-xs text-[var(--ink-muted)]">Network</dt><dd>{chain?.name ?? "Not connected"}</dd></div><div><dt className="font-data text-xs text-[var(--ink-muted)]">Operator role</dt><dd>{operator.data === undefined ? "Unavailable" : operator.data ? "Authorised" : "Missing"}</dd></div><div><dt className="font-data text-xs text-[var(--ink-muted)]">Simulation role</dt><dd>{simulator.data === undefined ? "Unavailable" : simulator.data ? "Authorised" : "Missing"}</dd></div></dl><div className="mt-5 flex flex-wrap gap-3"><WalletButton />{wrongNetwork ? <button className="button-primary" disabled={switching} onClick={() => switchChain({ chainId: baseSepolia.id })}>{switching ? "Switching…" : "Switch to Base Sepolia"}</button> : null}</div>{!publicConfig.walletConnectProjectId ? <div className="context-notice mt-5"><strong>WalletConnect unavailable</strong><p>Browser-injected wallets remain available. A WalletConnect project ID is required for mobile relay connections.</p></div> : null}<button className="button-primary mt-6" onClick={() => setActive("run")}>Review run</button></div> : null}
          {active === "run" ? <div><h2 className="font-[family-name:var(--font-heading)] text-xl">Run with explicit approval</h2><div className="mt-5 flex flex-wrap gap-3" role="group" aria-label="Observation type"><button className={mode === "simulation" ? "button-primary" : "button-secondary"} onClick={() => setMode("simulation")}>Controlled simulation</button><button className={mode === "live" ? "button-primary" : "button-secondary"} onClick={() => setMode("live")}>Verified feed observation</button></div>{mode === "simulation" ? <div className="mt-5 grid gap-4 md:grid-cols-2"><div><label className="field-label" htmlFor="simulation-answer">Simulated answer, USD with 8 decimals</label><input id="simulation-answer" className="input" inputMode="decimal" value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Required, no default price" /></div><div><label className="field-label" htmlFor="simulation-gap">Simulated observation gap, seconds</label><input id="simulation-gap" className="input" inputMode="numeric" value={gap} onChange={(event) => setGap(event.target.value)} /></div></div> : <div className="context-notice mt-5"><strong>Verified proxy read</strong><p>The adapter reads the latest round when your transaction executes. No price is entered or predicted by the browser.</p></div>}<div className="context-notice mt-5"><strong>Prerequisite check</strong><p>{!publicConfig.originAdapter ? "Origin adapter address is missing." : !address ? "Connect a wallet." : wrongNetwork ? "Switch to Base Sepolia." : !requiredRole ? `The connected account lacks the required ${mode === "live" ? "operator" : "simulation"} role.` : "Ready for wallet approval."}</p></div><button className="button-primary mt-5" disabled={!prerequisites || isPending || (mode === "simulation" && !answer)} onClick={submit}><MaterialIcon name="play_arrow" />{isPending ? "Waiting for wallet…" : mode === "live" ? "Publish latest observation" : "Run controlled simulation"}</button>{writeError ? <div className="context-notice mt-4" role="alert"><strong>Submission rejected or failed</strong><p>{writeError.message}</p><p>Correct the wallet, role or funding issue and retry.</p></div> : null}<button className="button-secondary ml-2 mt-5" onClick={() => setActive("verify")}>Open verification</button></div> : null}
          {active === "verify" ? <div><h2 className="font-[family-name:var(--font-heading)] text-xl">Verify actual outcomes</h2>{!hash ? <p className="mt-4 text-sm text-[var(--ink-muted)]">No transaction has been submitted in this workbench session.</p> : <div className="mt-5 space-y-4"><div><div className="font-data text-xs text-[var(--ink-muted)]">Origin transaction</div>{explorer ? <a className="break-all font-data text-sm text-[var(--cyan)]" href={explorer} target="_blank" rel="noreferrer">{hash} ↗</a> : <span className="break-all font-data text-sm">{hash}</span>}</div><div className="context-notice"><strong>{receipt.isLoading ? "Origin pending" : receipt.isSuccess ? "Origin confirmed" : "Origin status unavailable"}</strong><p>{receipt.isSuccess ? "The origin transaction is confirmed. Reactive inference and the destination pause remain pending until their own evidence is indexed." : "Do not interpret this transaction as a confirmed pause. Reconcile the indexer and inspect the full trace."}</p></div><Link className="button-primary" href="/activity">Inspect indexed evidence</Link></div>}<p className="mt-5 text-sm text-[var(--ink-muted)]">Controlled simulation evidence remains labelled throughout the trace. Failed, rejected and unconfirmed runs are not rewritten as successes.</p></div> : null}
        </section>
      </div>
    </div>
  );
}
