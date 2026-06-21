import { NextResponse } from "next/server";
import { getKnowledge } from "@/lib/data/source";
import { buildDna } from "@/lib/engines/dna";

export const dynamic = "force-dynamic";

export async function GET() {
  const k = await getKnowledge();
  return NextResponse.json(buildDna(k));
}
