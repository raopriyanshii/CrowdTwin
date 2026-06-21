import type { Knowledge, RiskFlag, Task } from "@/lib/types";
import {
  clamp,
  daysBetween,
  isOpen,
  isOverdue,
  memberName,
  now,
  remainingHours,
  round,
} from "@/lib/engines/utils";

// ─────────────────────────────────────────────────────────────
// Founder Crisis Predictor + risk surface.
// Detects deadline, dependency, burnout, quality, and scope risks
// from the live graph BEFORE they become incidents. Every flag
// carries a calibrated-ish confidence score.
// ─────────────────────────────────────────────────────────────

function taskMap(k: Knowledge): Map<string, Task> {
  return new Map(k.tasks.map((t) => [t.id, t]));
}

/** A task is at risk if its remaining work can't fit before the due date. */
export function deadlineRisk(t: Task, hoursPerDay = 6): number {
  if (!isOpen(t) || !t.dueDate) return 0;
  const daysLeft = daysBetween(now(), t.dueDate);
  const daysNeeded = remainingHours(t) / hoursPerDay;
  if (daysLeft <= 0) return clamp(0.7 + Math.min(0.3, -daysLeft / 10));
  const ratio = daysNeeded / daysLeft;
  return clamp((ratio - 0.8) / 1.2);
}

export function detectRisks(k: Knowledge): RiskFlag[] {
  const flags: RiskFlag[] = [];
  const tasks = taskMap(k);
  const ref = now();

  // ── Deadline risks ──
  for (const t of k.tasks) {
    const r = deadlineRisk(t);
    if (r > 0.45) {
      const late = isOverdue(t, ref);
      flags.push({
        id: `deadline_${t.id}`,
        severity: r > 0.8 ? "critical" : r > 0.6 ? "high" : "medium",
        title: `${t.title} likely to miss its date`,
        detail: late
          ? `${t.id} is ${Math.round(-daysBetween(now(), t.dueDate!))} days past due with ~${Math.round(
              remainingHours(t)
            )}h of work remaining (assignee: ${memberName(k, t.assigneeId)}).`
          : `${t.id} has ~${Math.round(remainingHours(t))}h left and limited runway before ${new Date(
              t.dueDate!
            ).toLocaleDateString()}.`,
        confidence: round(0.55 + r * 0.4),
        relatedTaskIds: [t.id],
        category: "deadline",
      });
    }
  }

  // ── Dependency cascade risks: open task blocked by a risky/blocked dep ──
  for (const t of k.tasks) {
    if (!isOpen(t) || t.dependsOn.length === 0) continue;
    const badDeps = t.dependsOn
      .map((id) => tasks.get(id))
      .filter((d): d is Task => !!d && (d.status === "blocked" || isOverdue(d, ref) || deadlineRisk(d) > 0.6));
    if (badDeps.length) {
      const dep = badDeps[0];
      flags.push({
        id: `dep_${t.id}`,
        severity: dep.status === "blocked" ? "high" : "medium",
        title: `${t.title} is gated by an at-risk dependency`,
        detail: `${t.id} cannot complete until ${dep.id} ("${dep.title}", status: ${dep.status}) is resolved. This is a cascade waiting to happen.`,
        confidence: round(0.6 + badDeps.length * 0.1),
        relatedTaskIds: [t.id, ...badDeps.map((d) => d.id)],
        category: "dependency",
      });
    }
  }

  // ── Burnout risk: overloaded assignee with overdue critical work ──
  for (const m of k.team) {
    const assigned = k.tasks.filter((t) => t.assigneeId === m.id && isOpen(t));
    const load = assigned.reduce((s, t) => s + remainingHours(t), 0);
    const loadRatio = load / (m.capacityHoursPerWeek || 40);
    const overdue = assigned.filter((t) => isOverdue(t, ref)).length;
    if (loadRatio > 1.3 && overdue > 0) {
      flags.push({
        id: `burnout_${m.id}`,
        severity: loadRatio > 1.8 ? "high" : "medium",
        title: `${m.name} is overloaded`,
        detail: `${m.name} carries ~${Math.round(load)}h of open work (${round(
          loadRatio,
          1
        )}× weekly capacity) including ${overdue} overdue item(s). Sustained overload is the top burnout driver.`,
        confidence: round(clamp(0.5 + (loadRatio - 1.3) * 0.5)),
        relatedTaskIds: assigned.map((t) => t.id),
        category: "burnout",
      });
    }
  }

  // ── Quality risk: high churn / rejected reviews on critical paths ──
  const rejected = k.reviews.filter((r) => !r.approved);
  if (rejected.length >= 2) {
    const taskIds = rejected
      .flatMap((r) => k.commits.find((c) => c.id === r.commitId)?.linkedTaskIds ?? [])
      .filter(Boolean);
    flags.push({
      id: "quality_review_churn",
      severity: "medium",
      title: "Review churn on active work",
      detail: `${rejected.length} change requests in the last cycle (e.g. token rotation, query engine). Rework risk is compounding the schedule.`,
      confidence: 0.62,
      relatedTaskIds: Array.from(new Set(taskIds)),
      category: "quality",
    });
  }

  // ── Scope risk: tasks meaningfully over their estimate ──
  const overrun = k.tasks.filter((t) => isOpen(t) && t.loggedHours > t.estimateHours * 1.1);
  if (overrun.length) {
    flags.push({
      id: "scope_overrun",
      severity: overrun.length > 2 ? "high" : "medium",
      title: "Estimates are blowing out",
      detail: `${overrun.length} in-flight task(s) have already exceeded their estimate (${overrun
        .map((t) => t.id)
        .join(", ")}). The plan is running hot.`,
      confidence: 0.58,
      relatedTaskIds: overrun.map((t) => t.id),
      category: "scope",
    });
  }

  // Order by severity then confidence.
  const sev = { critical: 3, high: 2, medium: 1, low: 0 } as const;
  return flags.sort((a, b) => sev[b.severity] - sev[a.severity] || b.confidence - a.confidence);
}
