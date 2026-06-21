import { NextResponse } from "next/server";
import { getKnowledge } from "@/lib/data/source";
import { generateStandups } from "@/lib/ai/features";

export const dynamic = "force-dynamic";

export async function GET() {
  const k = await getKnowledge();
  return NextResponse.json({ standups: generateStandups(k) });
}
