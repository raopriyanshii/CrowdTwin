import { NextResponse } from "next/server";
import { getKnowledge } from "@/lib/data/source";
import { contributionScores, memberHealth, teamHealthScore } from "@/lib/engines/mood";

export const dynamic = "force-dynamic";

export async function GET() {
  const k = await getKnowledge();
  return NextResponse.json({
    teamHealthScore: teamHealthScore(k),
    members: memberHealth(k),
    contributions: contributionScores(k),
  });
}
