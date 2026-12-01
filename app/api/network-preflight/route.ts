import { NextResponse } from "next/server";
import { createPublicClient, http, type PublicClient } from "viem";
import { baseSepolia, publicConfig, reactiveLasna } from "@/lib/chain";
import { feedAbi } from "@/lib/abi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const feeAbi = [
  { type: "function", name: "_gasPriceCoeffPer1000", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { type: "function", name: "_extraGas", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { type: "function", name: "_maxChargeGas", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
const SYSTEM = "0x8888888888888888888888888888888888888888" as const;
const BASE_PROXY = "0x476F44b11F5C942c58f4c8E3d0300E5710743585" as const;

async function inspect(client: PublicClient, address: `0x${string}`) {
  const code = await client.getCode({ address });
  const [coefficient, extraGas, maxChargeGas] = await Promise.all([
    client.readContract({ address, abi: feeAbi, functionName: "_gasPriceCoeffPer1000" }),
    client.readContract({ address, abi: feeAbi, functionName: "_extraGas" }),
    client.readContract({ address, abi: feeAbi, functionName: "_maxChargeGas" }),
  ]);
  return { codeBytes: code ? (code.length - 2) / 2 : 0, coefficient: coefficient.toString(), extraGas: extraGas.toString(), maxChargeGas: maxChargeGas.toString() };
}

export async function GET() {
  const errors: string[] = [];
  const base = createPublicClient({ chain: baseSepolia, transport: http(publicConfig.destinationRpc, { timeout: 10000, retryCount: 1 }) });
  const lasna = createPublicClient({ chain: reactiveLasna, transport: http(publicConfig.reactiveRpc, { timeout: 10000, retryCount: 1 }) });
  const result: Record<string, unknown> = { checkedAt: new Date().toISOString() };
  try {
    const chainId = await base.getChainId();
    const proxy = await inspect(base as unknown as PublicClient, BASE_PROXY);
    let feed: Record<string, string> = { status: "not configured" };
    if (publicConfig.feedProxy) {
      const [round, decimals, aggregator] = await Promise.all([
        base.readContract({ address: publicConfig.feedProxy, abi: feedAbi, functionName: "latestRoundData" }),
        base.readContract({ address: publicConfig.feedProxy, abi: feedAbi, functionName: "decimals" }),
        base.readContract({ address: publicConfig.feedProxy, abi: feedAbi, functionName: "aggregator" }),
      ]);
      feed = {
        proxy: publicConfig.feedProxy,
        aggregator,
        decimals: decimals.toString(),
        roundId: round[0].toString(),
        answer: round[1].toString(),
        updatedAt: round[3].toString(),
        answeredInRound: round[4].toString(),
      };
    }
    result.baseSepolia = { chainId, callbackProxy: BASE_PROXY, ...proxy, feed };
  } catch (error) {
    errors.push(`Base Sepolia: ${error instanceof Error ? error.message : String(error)}`);
  }
  try {
    const chainId = await lasna.getChainId();
    const system = await inspect(lasna as unknown as PublicClient, SYSTEM);
    result.lasna = { chainId, system: SYSTEM, ...system };
  } catch (error) {
    errors.push(`Lasna: ${error instanceof Error ? error.message : String(error)}`);
  }
  return NextResponse.json({ ...result, errors, liveProof: "Network reads only. Funded origin, Reactive and destination transactions remain unverified." }, { status: errors.length ? 207 : 200 });
}
