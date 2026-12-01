"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useAccount, useReadContract, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { formatUnits, keccak256, parseUnits, toBytes } from "viem";
import { baseSepolia, publicConfig, reactiveLasna, transactionExplorer } from "@/lib/chain";
import { modelAbi, reactiveMonitorAbi, vaultAbi } from "@/lib/abi";
import { DEFAULT_PROTOCOL_ID, ZERO_ADDRESS } from "@/lib/constants";
import { WalletButton } from "./wallet-button";

function TransactionState({ label, hash, error, pending, receipt, chainId }: { label: string; hash?: `0x${string}`; error?: Error | null; pending: boolean; receipt: { isLoading: boolean; isSuccess: boolean }; chainId: number }) {
  if (error) return <div className="context-notice mt-4" role="alert"><strong>{label} rejected or failed</strong><p>{error.message}</p><p>No confirmed state change is claimed.</p></div>;
  if (!hash && !pending) return null;
  const url = transactionExplorer(chainId, hash);
  return <div className="context-notice mt-4" aria-live="polite"><strong>{receipt.isSuccess ? `${label} confirmed` : `${label} pending`}</strong>{url && hash ? <a className="break-all font-data text-xs text-[var(--cyan)]" href={url} target="_blank" rel="noreferrer">{hash} ↗</a> : <p>Wait for the transaction receipt and indexed contract state before treating this as confirmed.</p>}</div>;
}

export function ManagementWorkspace() {
  const { address, chain } = useAccount();
  const { switchChain } = useSwitchChain();
  const [threshold, setThreshold] = useState("");
  const [maxStale, setMaxStale] = useState("");
  const [maxRetries, setMaxRetries] = useState("");
  const [ttl, setTtl] = useState("");
  const [model, setModel] = useState(publicConfig.model ?? "");
  const [recipient, setRecipient] = useState(publicConfig.callbackAdapter ?? "");
  const [stalePolicy, setStalePolicy] = useState("0");
  const [active, setActive] = useState(false);
  const [review, setReview] = useState(false);
  const initialized = useRef(false);
  const configAdminRole = useMemo(() => keccak256(toBytes("CONFIG_ADMIN_ROLE")), []);
  const recoveryRole = useMemo(() => keccak256(toBytes("RECOVERY_ROLE")), []);
  const protocol = useReadContract({ address: publicConfig.reactiveMonitor, abi: reactiveMonitorAbi, functionName: "protocols", args: [DEFAULT_PROTOCOL_ID], chainId: reactiveLasna.id, query: { enabled: Boolean(publicConfig.reactiveMonitor) } });
  const recommended = useReadContract({ address: publicConfig.model, abi: modelAbi, functionName: "RECOMMENDED_THRESHOLD", chainId: reactiveLasna.id, query: { enabled: Boolean(publicConfig.model) } });
  const configRole = useReadContract({ address: publicConfig.reactiveMonitor, abi: reactiveMonitorAbi, functionName: "hasRole", args: [configAdminRole, address ?? ZERO_ADDRESS], chainId: reactiveLasna.id, query: { enabled: Boolean(publicConfig.reactiveMonitor && address) } });
  const canRecover = useReadContract({ address: publicConfig.vault, abi: vaultAbi, functionName: "hasRole", args: [recoveryRole, address ?? ZERO_ADDRESS], chainId: baseSepolia.id, query: { enabled: Boolean(publicConfig.vault && address) } });
  const paused = useReadContract({ address: publicConfig.vault, abi: vaultAbi, functionName: "paused", args: [DEFAULT_PROTOCOL_ID], chainId: baseSepolia.id, query: { enabled: Boolean(publicConfig.vault) } });
  const episode = useReadContract({ address: publicConfig.vault, abi: vaultAbi, functionName: "latestEpisode", args: [DEFAULT_PROTOCOL_ID], chainId: baseSepolia.id, query: { enabled: Boolean(publicConfig.vault) } });
  const pendingIncident = useReadContract({ address: publicConfig.reactiveMonitor, abi: reactiveMonitorAbi, functionName: "incidentPending", args: [DEFAULT_PROTOCOL_ID], chainId: reactiveLasna.id, query: { enabled: Boolean(publicConfig.reactiveMonitor) } });
  const configWrite = useWriteContract();
  const configReceipt = useWaitForTransactionReceipt({ hash: configWrite.data });
  const recoveryWrite = useWriteContract();
  const recoveryReceipt = useWaitForTransactionReceipt({ hash: recoveryWrite.data });
  const retryWrite = useWriteContract();
  const retryReceipt = useWaitForTransactionReceipt({ hash: retryWrite.data });

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (initialized.current || (!protocol.data && recommended.data === undefined)) return;
      const value = protocol.data as readonly [`0x${string}`, bigint, number, bigint, number, bigint, `0x${string}`, boolean] | undefined;
      if (value && value[0] !== ZERO_ADDRESS) {
        setModel(value[0]);
        setThreshold(formatUnits(value[1], 6));
        setStalePolicy(String(value[2]));
        setMaxStale(value[3].toString());
        setMaxRetries(value[4].toString());
        setTtl(value[5].toString());
        setRecipient(value[6]);
        setActive(value[7]);
      } else {
        if (recommended.data !== undefined) setThreshold(formatUnits(recommended.data, 6));
        if (publicConfig.model) setModel(publicConfig.model);
        if (publicConfig.callbackAdapter) setRecipient(publicConfig.callbackAdapter);
      }
      initialized.current = true;
    }, 0);
    return () => clearTimeout(timeout);
  }, [protocol.data, recommended.data]);

  const reactiveWrongNetwork = Boolean(address && chain?.id !== reactiveLasna.id);
  const destinationWrongNetwork = Boolean(address && chain?.id !== baseSepolia.id);
  const canConfigure = Boolean(publicConfig.reactiveMonitor && address && configRole.data && !reactiveWrongNetwork && model && recipient && threshold && maxStale && maxRetries && ttl);
  const canResume = Boolean(publicConfig.vault && address && canRecover.data && paused.data && !destinationWrongNetwork && episode.data !== undefined);
  const canRetry = Boolean(publicConfig.reactiveMonitor && address && configRole.data && pendingIncident.data && !reactiveWrongNetwork);
  const oldValues = protocol.data ? JSON.stringify(protocol.data, (_key, value) => typeof value === "bigint" ? value.toString() : value, 2) : "Current configuration unavailable";
  const newValues = JSON.stringify({ protocolId: DEFAULT_PROTOCOL_ID, model, threshold, stalePolicy: stalePolicy === "0" ? "CONTINUE_AND_ALERT" : "REQUEST_PAUSE", maxStaleSeconds: maxStale, maxRetries, callbackTtlSeconds: ttl, callbackRecipient: recipient, active }, null, 2);

  function confirmConfiguration() {
    if (!publicConfig.reactiveMonitor || !canConfigure) return;
    configWrite.writeContract({ address: publicConfig.reactiveMonitor, abi: reactiveMonitorAbi, functionName: "configureProtocol", args: [DEFAULT_PROTOCOL_ID, model as `0x${string}`, parseUnits(threshold, 6), Number(stalePolicy), BigInt(maxStale), Number(maxRetries), BigInt(ttl), recipient as `0x${string}`, active], chainId: reactiveLasna.id });
  }

  return (
    <section className="mt-12" aria-labelledby="management-heading">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Role-scoped management</p><h2 id="management-heading" className="mt-1 font-[family-name:var(--font-heading)] text-xl md:text-2xl">Confirmed values before changes</h2></div><WalletButton /></div>
      <div className="main-panel mt-5">
        <div className="space-y-4 border-t border-[var(--line)] py-6 first:border-t-0">
          <h3 className="font-[family-name:var(--font-heading)] text-lg">Protocol and permissions</h3>
          <dl className="grid gap-4 text-sm md:grid-cols-2"><div><dt className="font-data text-xs text-[var(--ink-muted)]">Selected account</dt><dd className="break-all">{address ?? "Not connected"}</dd></div><div><dt className="font-data text-xs text-[var(--ink-muted)]">Selected network</dt><dd>{chain?.name ?? "Not connected"}</dd></div><div><dt className="font-data text-xs text-[var(--ink-muted)]">Configuration role</dt><dd>{configRole.data === undefined ? "Unavailable" : configRole.data ? "Authorised" : "Missing"}</dd></div><div><dt className="font-data text-xs text-[var(--ink-muted)]">Recovery role</dt><dd>{canRecover.data === undefined ? "Unavailable" : canRecover.data ? "Authorised" : "Missing"}</dd></div></dl>
          <div><div className="font-data text-xs text-[var(--ink-muted)]">Current on-chain configuration</div><pre className="mt-2 max-h-64 overflow-auto rounded-[10px] bg-[var(--bg-base)] p-3 text-xs whitespace-pre-wrap">{oldValues}</pre></div>
          {reactiveWrongNetwork ? <button className="button-primary" onClick={() => switchChain({ chainId: reactiveLasna.id })}>Switch to Reactive Lasna</button> : null}
        </div>
        <div className="space-y-4 border-t border-[var(--line)] py-6">
          <h3 className="font-[family-name:var(--font-heading)] text-lg">Model, threshold, stale and retry policy</h3>
          <p className="text-sm text-[var(--ink-muted)]">The protocol deliberately opts into an immutable model version. Blank values are never replaced with invented settings.</p>
          <div className="grid gap-4 md:grid-cols-2"><div><label className="field-label" htmlFor="manage-model">Model address</label><input id="manage-model" className="input" value={model} onChange={(event) => setModel(event.target.value)} /></div><div><label className="field-label" htmlFor="manage-threshold">Logit threshold, 6 decimal scale</label><input id="manage-threshold" className="input" inputMode="decimal" value={threshold} onChange={(event) => setThreshold(event.target.value)} /></div><div><label className="field-label" htmlFor="manage-stale">Stale / invalid source policy</label><select id="manage-stale" className="input" value={stalePolicy} onChange={(event) => setStalePolicy(event.target.value)}><option value="0">Continue and alert</option><option value="1">Request pause</option></select></div><div><label className="field-label" htmlFor="manage-max-stale">Maximum source age, seconds</label><input id="manage-max-stale" className="input" inputMode="numeric" value={maxStale} onChange={(event) => setMaxStale(event.target.value)} /></div><div><label className="field-label" htmlFor="manage-retries">Maximum operator retries, 0–10</label><input id="manage-retries" className="input" inputMode="numeric" value={maxRetries} onChange={(event) => setMaxRetries(event.target.value)} /></div><div><label className="field-label" htmlFor="manage-ttl">Callback expiry, seconds</label><input id="manage-ttl" className="input" inputMode="numeric" value={ttl} onChange={(event) => setTtl(event.target.value)} /></div><div className="md:col-span-2"><label className="field-label" htmlFor="manage-recipient">Destination callback adapter</label><input id="manage-recipient" className="input" value={recipient} onChange={(event) => setRecipient(event.target.value)} /></div></div>
          <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-11 w-11 accent-[var(--cyan)]" checked={active} onChange={(event) => setActive(event.target.checked)} />Deliberately enable this protocol integration</label>
          {!review ? <button className="button-primary" disabled={!canConfigure} onClick={() => setReview(true)}>Review old and new values</button> : <div className="secondary-surface"><h4 className="font-[family-name:var(--font-heading)]">Review before wallet confirmation</h4><div className="mt-3 grid gap-3 md:grid-cols-2"><div><div className="font-data text-xs text-[var(--ink-muted)]">Old</div><pre className="mt-2 max-h-64 overflow-auto text-xs whitespace-pre-wrap">{oldValues}</pre></div><div><div className="font-data text-xs text-[var(--ink-muted)]">New</div><pre className="mt-2 max-h-64 overflow-auto text-xs whitespace-pre-wrap">{newValues}</pre></div></div><div className="mt-4 flex flex-wrap gap-3"><button className="button-primary" disabled={configWrite.isPending || configReceipt.isLoading} onClick={confirmConfiguration}>{configWrite.isPending ? "Waiting for wallet…" : "Confirm configuration transaction"}</button><button className="button-secondary" onClick={() => setReview(false)}>Edit values</button></div></div>}
          {!canConfigure && !review ? <p className="text-sm text-[var(--ink-muted)]">Connect with the configuration role on Reactive Lasna and complete every required value to enable this action.</p> : null}
          <TransactionState label="Configuration" hash={configWrite.data} error={configWrite.error} pending={configWrite.isPending} receipt={configReceipt} chainId={reactiveLasna.id} />
          <div className="border-t border-[var(--line)] pt-5"><h4 className="font-[family-name:var(--font-heading)]">Operator-led retry</h4><p className="mt-1 text-sm text-[var(--ink-muted)]">Retries are bounded by the confirmed policy and safe under late original delivery. A timeout alone is not proof of failure.</p><button className="button-secondary mt-3" disabled={!canRetry || retryWrite.isPending} onClick={() => publicConfig.reactiveMonitor && retryWrite.writeContract({ address: publicConfig.reactiveMonitor, abi: reactiveMonitorAbi, functionName: "retryIncident", args: [DEFAULT_PROTOCOL_ID], chainId: reactiveLasna.id })}>Submit bounded retry</button>{!canRetry ? <p className="mt-2 text-xs text-[var(--ink-muted)]">Requires a pending incident, the configuration role and Reactive Lasna.</p> : null}<TransactionState label="Retry" hash={retryWrite.data} error={retryWrite.error} pending={retryWrite.isPending} receipt={retryReceipt} chainId={reactiveLasna.id} /></div>
        </div>
        <div className="space-y-4 border-t border-[var(--line)] py-6">
          <h3 className="font-[family-name:var(--font-heading)] text-lg">Recovery</h3>
          <p className="text-sm text-[var(--ink-muted)]">Resume is a separate authorised action, available only after a confirmed pause on the destination. Old callbacks are rejected after recovery.</p>
          <dl className="grid gap-4 text-sm md:grid-cols-2"><div><dt className="font-data text-xs text-[var(--ink-muted)]">Destination pause</dt><dd>{paused.data === undefined ? "Unknown" : paused.data ? "Pause confirmed" : "Not paused"}</dd></div><div><dt className="font-data text-xs text-[var(--ink-muted)]">Latest confirmed episode</dt><dd>{episode.data?.toString() ?? "Unknown"}</dd></div></dl>
          {destinationWrongNetwork ? <button className="button-primary" onClick={() => switchChain({ chainId: baseSepolia.id })}>Switch to Base Sepolia</button> : null}
          <button className="button-primary" disabled={!canResume || recoveryWrite.isPending} onClick={() => publicConfig.vault && episode.data !== undefined && recoveryWrite.writeContract({ address: publicConfig.vault, abi: vaultAbi, functionName: "resume", args: [DEFAULT_PROTOCOL_ID, episode.data], chainId: baseSepolia.id })}>Resume protocol</button>
          {!canResume ? <p className="text-sm text-[var(--ink-muted)]">Requires a confirmed pause, the recovery role and Base Sepolia. Stale or unavailable role evidence keeps this disabled.</p> : null}
          <TransactionState label="Recovery" hash={recoveryWrite.data} error={recoveryWrite.error} pending={recoveryWrite.isPending} receipt={recoveryReceipt} chainId={baseSepolia.id} />
        </div>
      </div>
    </section>
  );
}
