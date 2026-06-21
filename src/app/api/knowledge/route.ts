import { NextResponse } from "next/server";
import { dataSourceStatus, getKnowledge } from "@/lib/data/source";
import { buildGraph } from "@/lib/engines/graph";

export const dynamic = "force-dynamic";

export async function GET() {
  const k = await getKnowledge();
  return NextResponse.json({
    graph: buildGraph(k),
    status: dataSourceStatus(),
    counts: {
      tasks: k.tasks.length,
      docs: k.docs.length,
      commits: k.commits.length,
      meetings: k.meetings.length,
      members: k.team.length,
    },
  });
}
