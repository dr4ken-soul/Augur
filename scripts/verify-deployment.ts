import { existsSync } from "node:fs";
import { createPublicClient, http } from "viem";
import { feedAbi, modelAbi } from "../lib/abi";

if (existsSync(".env")) process.loadEnvFile(".env");
const { baseSepolia, publicConfig, reactiveLasna } = await import("../lib/chain");
const paymentAbi = [
  { type: "function", name: "debt", stateMutability: "view", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "reserves", stateMutability: "view", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "_SERVICE_PROVIDER", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { type: "function", name: "_CALLBACK_SENDER", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
] as const;
const required = {
  originAdapter: publicConfig.originAdapter,
  reactiveMonitor: publicConfig.reactiveMonitor,
  callbackAdapter: publicConfig.callbackAdapter,
  vault: publicConfig.vault,
  model: publicConfig.model,
  feedProxy: publicConfig.feedProxy,
};
const failures: string[] = [];
for (const [name, address] of Object.entries(required)) if (!address) failures.push(`${name} is not configured`);
const evidence: Record<string, unknown> = { checkedAt: new Date().toISOString(), failures };
if (!failures.length) {
  const base = createPublicClient({ chain: baseSepolia, transport: http(publicConfig.destinationRpc, { timeout: 12000 }) });
  const reactive = createPublicClient({ chain: reactiveLasna, transport: http(publicConfig.reactiveRpc, { timeout: 12000 }) });
  try {
    const [baseId, reactiveId] = await Promise.all([base.getChainId(), reactive.getChainId()]);
    if (baseId !== 84532) failures.push(`destination chain ${baseId} is not Base Sepolia`);
    if (reactiveId !== 5318007) failures.push(`reactive chain ${reactiveId} is not Lasna`);
    for (const [name, address] of Object.entries(required)) {
      const client = name === "reactiveMonitor" || name === "model" ? reactive : base;
      const code = await client.getCode({ address: address! });
      evidence[`${name}CodeBytes`] = code ? (code.length - 2) / 2 : 0;
      if (!code || code === "0x") failures.push(`${name} has no deployed code`);
    }
    const [round, decimals, aggregator, modelVersion, callbackSender, reactiveProvider, callbackProvider] = await Promise.all([
      base.readContract({ address: required.feedProxy!, abi: feedAbi, functionName: "latestRoundData" }),
      base.readContract({ address: required.feedProxy!, abi: feedAbi, functionName: "decimals" }),
      base.readContract({ address: required.feedProxy!, abi: feedAbi, functionName: "aggregator" }),
      reactive.readContract({ address: required.model!, abi: modelAbi, functionName: "MODEL_VERSION" }),
      base.readContract({ address: required.callbackAdapter!, abi: paymentAbi, functionName: "_CALLBACK_SENDER" }),
      reactive.readContract({ address: required.reactiveMonitor!, abi: paymentAbi, functionName: "_SERVICE_PROVIDER" }),
      base.readContract({ address: required.callbackAdapter!, abi: paymentAbi, functionName: "_SERVICE_PROVIDER" }),
    ]);
    if (round[1] <= 0n || round[3] === 0n || round[4] !== round[0]) failures.push("feed latest round is invalid");
    if (callbackSender.toLowerCase() !== required.reactiveMonitor!.toLowerCase()) failures.push("callback sender does not match reactive monitor");
    if (reactiveProvider.toLowerCase() !== "0x8888888888888888888888888888888888888888") failures.push("reactive system provider mismatch");
    if (callbackProvider.toLowerCase() !== "0x476f44b11f5c942c58f4c8e3d0300e5710743585") failures.push("Base Sepolia callback proxy mismatch");
    const [reactiveDebt, reactiveReserves, callbackDebt, callbackReserves] = await Promise.all([
      reactive.readContract({ address: reactiveProvider, abi: paymentAbi, functionName: "debt", args: [required.reactiveMonitor!] }),
      reactive.readContract({ address: reactiveProvider, abi: paymentAbi, functionName: "reserves", args: [required.reactiveMonitor!] }),
      base.readContract({ address: callbackProvider, abi: paymentAbi, functionName: "debt", args: [required.callbackAdapter!] }),
      base.readContract({ address: callbackProvider, abi: paymentAbi, functionName: "reserves", args: [required.callbackAdapter!] }),
    ]);
    Object.assign(evidence, { feed: { roundId: round[0].toString(), answer: round[1].toString(), updatedAt: round[3].toString(), decimals, aggregator }, modelVersion, callbackSender, reactiveProvider, callbackProvider, funding: { reactiveDebt: reactiveDebt.toString(), reactiveReserves: reactiveReserves.toString(), callbackDebt: callbackDebt.toString(), callbackReserves: callbackReserves.toString() } });
  } catch (error) {
    failures.push(error instanceof Error ? error.message : String(error));
  }
}
console.log(JSON.stringify({ ...evidence, failures }, null, 2));
if (failures.length) process.exitCode = 1;
