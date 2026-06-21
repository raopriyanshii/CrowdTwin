import { NextResponse } from "next/server";
import { getKnowledge } from "@/lib/data/source";
import { buildCopilotReport } from "@/lib/engines/copilot";

export const dynamic = "force-dynamic";

export async function GET() {
  const k = await getKnowledge();
  return NextResponse.json(buildCopilotReport(k));
}
