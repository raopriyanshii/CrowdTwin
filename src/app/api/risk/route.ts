import { NextResponse } from "next/server";
import { getKnowledge } from "@/lib/data/source";
import { detectRisks } from "@/lib/engines/risk";

export const dynamic = "force-dynamic";

export async function GET() {
  const k = await getKnowledge();
  return NextResponse.json({ risks: detectRisks(k) });
}
