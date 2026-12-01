import { NextResponse } from "next/server";
import { getEvidenceRepository } from "@/lib/evidence/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ event: string }> }) {
  const { event } = await params;
  const record = await getEvidenceRepository().getEvent(event);
  if (!record) return NextResponse.json({ error: "Event is not indexed or is unavailable" }, { status: 404 });
  return NextResponse.json(record);
}
