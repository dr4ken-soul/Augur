import { NextResponse } from "next/server";
import { reconcileOnce } from "@/lib/evidence/indexer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ status: "unavailable", error: "CRON_SECRET is not configured; public reconciliation is disabled" }, { status: 503 });
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ status: "unauthorised" }, { status: 401 });
  }
  const report = await reconcileOnce();
  return NextResponse.json(report, { status: report.errors.length ? 207 : 200 });
}
