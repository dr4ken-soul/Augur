import { baseSepolia } from "viem/chains";
import { defineChain } from "viem";

export const reactiveLasna = defineChain({
  id: 5318007,
  name: "Reactive Lasna",
  nativeCurrency: { name: "lREACT", symbol: "lREACT", decimals: 18 },
  rpcUrls: { default: { http: [process.env.NEXT_PUBLIC_REACTIVE_RPC_URL ?? "https://lasna-rpc.rnk.dev/"] } },
  blockExplorers: { default: { name: "Reactscan", url: "https://lasna.reactscan.net" } },
  testnet: true,
});

export { baseSepolia };

export function configuredAddress(value: string | undefined): `0x${string}` | undefined {
  return value && /^0x[0-9a-fA-F]{40}$/.test(value) ? (value as `0x${string}`) : undefined;
}

export const publicConfig = {
  chainId: Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 84532),
  reactiveChainId: Number(process.env.NEXT_PUBLIC_REACTIVE_CHAIN_ID ?? 5318007),
  originRpc: process.env.NEXT_PUBLIC_ORIGIN_RPC_URL ?? "https://sepolia.base.org",
  destinationRpc: process.env.NEXT_PUBLIC_DESTINATION_RPC_URL ?? "https://sepolia.base.org",
  reactiveRpc: process.env.NEXT_PUBLIC_REACTIVE_RPC_URL ?? "https://lasna-rpc.rnk.dev/",
  feedProxy: configuredAddress(process.env.NEXT_PUBLIC_FEED_PROXY_ADDRESS),
  sequencerFeed: configuredAddress(process.env.NEXT_PUBLIC_SEQUENCER_FEED_ADDRESS),
  originAdapter: configuredAddress(process.env.NEXT_PUBLIC_ORIGIN_ADAPTER_ADDRESS ?? process.env.ORIGIN_ADAPTER_ADDRESS),
  reactiveMonitor: configuredAddress(process.env.NEXT_PUBLIC_REACTIVE_MONITOR_ADDRESS ?? process.env.REACTIVE_MONITOR_ADDRESS),
  callbackAdapter: configuredAddress(process.env.NEXT_PUBLIC_CALLBACK_ADAPTER_ADDRESS ?? process.env.CALLBACK_ADAPTER_ADDRESS),
  vault: configuredAddress(process.env.NEXT_PUBLIC_VAULT_ADDRESS ?? process.env.VAULT_ADDRESS),
  model: configuredAddress(process.env.NEXT_PUBLIC_MODEL_ADDRESS ?? process.env.MODEL_ADDRESS),
  walletConnectProjectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID,
};

export function explorerFor(chainId: number) {
  if (chainId === 5318007) return "https://lasna.reactscan.net";
  if (chainId === 84532) return "https://sepolia.basescan.org";
  if (chainId === 1301) return "https://sepolia.uniscan.xyz";
  return undefined;
}

export function transactionExplorer(chainId: number, hash: string | undefined) {
  const base = explorerFor(chainId);
  if (!base || !hash || !/^0x[0-9a-fA-F]{64}$/.test(hash)) return undefined;
  return `${base}/tx/${hash}`;
}
