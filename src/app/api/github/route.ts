import { NextResponse } from "next/server";
import { getKnowledge } from "@/lib/data/source";
import { buildChangelog, changelogMarkdown } from "@/lib/engines/github-memory";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const k = await getKnowledge();
  const days = Number(new URL(req.url).searchParams.get("days") ?? 14);
  const changelog = buildChangelog(k, days);
  return NextResponse.json({ changelog, markdown: changelogMarkdown(changelog) });
}
