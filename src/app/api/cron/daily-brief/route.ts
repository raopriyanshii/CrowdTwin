import { NextResponse } from "next/server";
import { getKnowledge } from "@/lib/data/source";
import { buildCopilotReport } from "@/lib/engines/copilot";

export const dynamic = "force-dynamic";

// ─────────────────────────────────────────────────────────────
// Daily Founder Copilot brief. Wire this to Vercel Cron (see
// vercel.json) or Trigger.dev/Inngest to run every morning. It
// generates the report and (in production) would post to Slack /
// Notion. Protect with CRON_SECRET when deployed.
// ─────────────────────────────────────────────────────────────

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const k = await getKnowledge({ fresh: true });
  const report = buildCopilotReport(k);

  // In production: deliver to Slack/Notion here.
  // await postToSlack(report); await appendToNotion(report);

  return NextResponse.json({ delivered: true, generatedAt: report.date, report });
}
