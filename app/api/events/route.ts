import { NextResponse } from "next/server";
import { getEvidenceRepository } from "@/lib/evidence/repository";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  cursor: z.string().optional(),
  status: z.string().optional(),
  protocolId: z.string().optional(),
  simulation: z.enum(["true", "false"]).optional(),
});

export async function GET(request: Request) {
  try {
    const parsed = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const result = await getEvidenceRepository().listEvents({
      ...parsed,
      simulation: parsed.simulation ? parsed.simulation === "true" : undefined,
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Events are unavailable" }, { status: 400 });
  }
}
