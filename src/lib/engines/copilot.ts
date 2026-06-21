import type { CopilotReport, Knowledge } from "@/lib/types";
import { detectRisks } from "@/lib/engines/risk";
import { memberHealth } from "@/lib/engines/mood";
import {
  clamp,
  daysBetween,
  isOpen,
  isOverdue,
  now,
  remainingHours,
  round,
} from "@/lib/engines/utils";

// ─────────────────────────────────────────────────────────────
// FOUNDER COPILOT — the daily AI chief-of-staff briefing.
// Blockers, risks, delayed tasks, workload, and a single sprint
// health score, generated from the live graph. Designed to run on a
// morning cron (Trigger.dev/Inngest) and post to Slack/Notion.
// ─────────────────────────────────────────────────────────────

export function sprintHealthScore(k: Knowledge): number {
  const active = k.sprints.find(
    (s) => daysBetween(s.startDate, now()) >= 0 && daysBetween(now(), s.endDate) >= 0
  );
  const taskIds = new Set(active?.taskIds ?? k.tasks.map((t) => t.id));
  const tasks = k.tasks.filter((t) => taskIds.has(t.id));
  if (tasks.length === 0) return 70;

  const done = tasks.filter((t) => t.status === "done").length;
  const blocked = tasks.filter((t) => t.status === "blocked").length;
  const overdue = tasks.filter((t) => isOverdue(t)).length;
  const completionRatio = done / tasks.length;

  // Time progress through the sprint window.
  const timeProgress = active
    ? clamp(daysBetween(active.startDate, now()) / Math.max(1, daysBetween(active.startDate, active.endDate)))
    : 0.5;

  // Penalize being behind the burn line, plus blocked/overdue drag.
  const behind = clamp(timeProgress - completionRatio, 0, 1);
  const raw =
    completionRatio * 0.5 -
    behind * 0.3 -
    (blocked / tasks.length) * 0.25 -
    (overdue / tasks.length) * 0.25 +
    0.5;

  return Math.round(clamp(raw) * 100);
}

export function buildCopilotReport(k: Knowledge): CopilotReport {
  const health = sprintHealthScore(k);
  const risks = detectRisks(k);

  const blockers = k.tasks
    .filter((t) => t.status === "blocked")
    .map((t) => {
      const dep = t.dependsOn
        .map((id) => k.tasks.find((x) => x.id === id))
        .find((d) => d && d.status !== "done");
      return {
        taskId: t.id,
        title: t.title,
        detail: dep
          ? `Blocked by ${dep.id} ("${dep.title}", ${dep.status}).`
          : "Externally blocked — needs founder unblocking.",
      };
    });

  const delayedTasks = k.tasks
    .filter((t) => isOverdue(t))
    .map((t) => ({
      taskId: t.id,
      title: t.title,
      daysLate: Math.round(-daysBetween(now(), t.dueDate!)),
    }))
    .sort((a, b) => b.daysLate - a.daysLate);

  const workload = memberHealth(k)
    .map((m) => ({ memberId: m.memberId, name: m.name, loadRatio: m.loadRatio }))
    .sort((a, b) => b.loadRatio - a.loadRatio);

  const recommendations: string[] = [];
  const overloaded = workload.find((w) => w.loadRatio > 1.4);
  if (overloaded) recommendations.push(`Rebalance work away from ${overloaded.name} (${overloaded.loadRatio}× capacity).`);
  if (blockers.length) recommendations.push(`Unblock ${blockers[0].taskId} today — it is on the launch critical path.`);
  const critRisk = risks.find((r) => r.severity === "critical" || r.severity === "high");
  if (critRisk) recommendations.push(critRisk.title + " — " + critRisk.detail.split(".")[0] + ".");
  if (recommendations.length === 0) recommendations.push("Hold the line — sprint is tracking to plan.");

  const summary =
    `Sprint health is ${health}/100. ` +
    (blockers.length ? `${blockers.length} blocker(s), ` : "No blockers, ") +
    `${delayedTasks.length} task(s) overdue, and ${risks.filter((r) => r.severity !== "low").length} active risk(s). ` +
    (overloaded ? `${overloaded.name} is overloaded. ` : "Workload is balanced. ") +
    "Authentication remains the critical path to launch.";

  return {
    date: new Date().toISOString(),
    sprintHealthScore: health,
    summary,
    blockers,
    risks: risks.slice(0, 6),
    delayedTasks,
    workload,
    recommendations,
  };
}
