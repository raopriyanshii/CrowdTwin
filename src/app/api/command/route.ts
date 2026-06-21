import { NextResponse } from "next/server";
import { getKnowledge } from "@/lib/data/source";
import { askBrain } from "@/lib/ai/features";
import { buildCopilotReport } from "@/lib/engines/copilot";
import { predictTwin } from "@/lib/engines/twin";
import { teamHealthScore, memberHealth } from "@/lib/engines/mood";
import { buildChangelog } from "@/lib/engines/github-memory";
import { isOverdue, now, daysBetween, round } from "@/lib/engines/utils";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// ─────────────────────────────────────────────────────────────
// Command Palette router. Slash-commands resolve to instant
// engine answers; anything else is routed to the AI Project Brain.
// ─────────────────────────────────────────────────────────────

export async function POST(req: Request) {
  const { command } = (await req.json().catch(() => ({}))) as { command?: string };
  const input = (command ?? "").trim();
  if (!input) return NextResponse.json({ error: "Empty command" }, { status: 400 });

  const k = await getKnowledge();
  const cmd = input.toLowerCase().replace(/^\//, "");

  if (cmd.startsWith("what changed")) {
    const cl = buildChangelog(k, 7);
    return NextResponse.json({
      kind: "changelog",
      title: "What changed this week",
      answer: `${cl.stats.commits} commits (+${cl.stats.additions}/-${cl.stats.deletions}) from ${cl.stats.contributors} contributors.`,
      items: [...cl.features.map((f) => `✨ ${f}`), ...cl.fixes.map((f) => `🐛 ${f}`)].slice(0, 8),
    });
  }

  if (cmd.startsWith("who is blocked") || cmd.startsWith("blocked")) {
    const blocked = k.tasks.filter((t) => t.status === "blocked");
    return NextResponse.json({
      kind: "blocked",
      title: "Who is blocked",
      answer: blocked.length ? `${blocked.length} task(s) are blocked.` : "Nobody is blocked.",
      items: blocked.map((t) => {
        const owner = k.team.find((m) => m.id === t.assigneeId)?.name ?? "Unassigned";
        return `${t.id} ${t.title} — ${owner}`;
      }),
    });
  }

  if (cmd.startsWith("launch readiness") || cmd.startsWith("launch")) {
    const twin = predictTwin(k);
    return NextResponse.json({
      kind: "launch",
      title: "Launch readiness",
      answer: `Launch probability ${Math.round(twin.baselineLaunchProbability * 100)}% (confidence ${Math.round(
        twin.confidence * 100
      )}%). Predicted slip: ${twin.predictedSlipDays} days.`,
      items: twin.atRiskTasks.map((t) => `${t.taskId} ${t.title} — ${Math.round(t.failureProbability * 100)}% fail risk`),
    });
  }

  if (cmd.startsWith("team health") || cmd.startsWith("health")) {
    const score = teamHealthScore(k);
    const members = memberHealth(k).sort((a, b) => a.healthScore - b.healthScore);
    return NextResponse.json({
      kind: "health",
      title: "Team health",
      answer: `Team health score: ${score}/100.`,
      items: members.map((m) => `${m.name}: ${m.healthScore}/100 ${m.silent ? "(silent contributor)" : ""}`),
    });
  }

  if (cmd.startsWith("standup") || cmd.startsWith("report") || cmd.startsWith("copilot")) {
    const report = buildCopilotReport(k);
    return NextResponse.json({
      kind: "report",
      title: "Founder Copilot",
      answer: report.summary,
      items: report.recommendations,
    });
  }

  // Fallback: natural-language question → AI Project Brain.
  const brain = await askBrain(k, input);
  return NextResponse.json({ kind: "brain", title: "AI Project Brain", answer: brain.answer, items: [] });
}
