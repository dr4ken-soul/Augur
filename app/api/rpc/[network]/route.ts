import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request, { params }: { params: Promise<{ network: string }> }) {
  const { network } = await params;
  const upstream = network === "base" ? process.env.ORIGIN_RPC_URL : network === "lasna" ? process.env.REACTIVE_RPC_URL : undefined;
  if (!upstream) return NextResponse.json({ error: "Unknown RPC network" }, { status: 404 });
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "RPC relay is not configured" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }
  const body = await request.text();
  if (body.length > 256_000 || !/^[\s]*[\[{]/.test(body)) {
    return NextResponse.json({ error: "Invalid JSON-RPC payload" }, { status: 400 });
  }
  try {
    const response = await fetch(upstream, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(45_000),
    });
    return new NextResponse(await response.text(), {
      status: response.status,
      headers: { "content-type": response.headers.get("content-type") ?? "application/json" },
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "RPC upstream unavailable" }, { status: 502 });
  }
}
