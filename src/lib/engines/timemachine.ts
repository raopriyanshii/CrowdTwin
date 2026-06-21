import type { Knowledge, TaskStatus, TimelineSnapshot } from "@/lib/types";
import { daysBetween, formatDate, now } from "@/lib/engines/utils";

// ─────────────────────────────────────────────────────────────
// TIME MACHINE — reconstruct what the team KNEW at any past moment.
// We replay the event log (task creation/completion, commits, docs,
// meetings, decisions) up to a cutoff to rebuild a faithful snapshot
// of the project's state-of-knowledge, enabling timeline playback.
// ─────────────────────────────────────────────────────────────

/**
 * Reconstruct task status as-of a timestamp. We can derive a clean
 * binary (created? completed?) from timestamps; in-between states are
 * inferred: a task created before the cutoff but not yet completed is
 * treated as in-progress/open, and its *current* status is used only
 * if the task hasn't changed since.
 */
function statusAsOf(
  k: Knowledge,
  taskId: string,
  cutoff: number
): TaskStatus | null {
  const t = k.tasks.find((x) => x.id === taskId);
  if (!t) return null;
  if (new Date(t.createdAt).getTime() > cutoff) return null; // didn't exist yet
  if (t.completedAt && new Date(t.completedAt).getTime() <= cutoff) return "done";
  // Open at cutoff — approximate by demoting "done/review" to in_progress.
  if (t.status === "done" || t.status === "review") return "in_progress";
  return t.status;
}

export function snapshotAt(k: Knowledge, asOfIso: string): TimelineSnapshot {
  const cutoff = new Date(asOfIso).getTime();

  const taskStatuses: Record<TaskStatus, number> = {
    backlog: 0,
    todo: 0,
    in_progress: 0,
    review: 0,
    done: 0,
    blocked: 0,
  };
  let knownTasks = 0;
  for (const t of k.tasks) {
    const s = statusAsOf(k, t.id, cutoff);
    if (s) {
      knownTasks++;
      taskStatuses[s]++;
    }
  }

  const shippedCommits = k.commits.filter((c) => new Date(c.date).getTime() <= cutoff).length;
  const openDocs = k.docs.filter((d) => new Date(d.createdAt).getTime() <= cutoff).length;

  const decisions = k.meetings
    .filter((m) => new Date(m.date).getTime() <= cutoff)
    .flatMap((m) => m.decisions);

  const ageDays = Math.round(daysBetween(cutoff, now()));
  const narrative =
    `As of ${formatDate(asOfIso)} (${ageDays} day${ageDays === 1 ? "" : "s"} ago), the team knew of ` +
    `${knownTasks} task(s): ${taskStatuses.done} done, ${taskStatuses.in_progress} in progress, ` +
    `${taskStatuses.blocked} blocked. ${shippedCommits} commit(s) had shipped and ${decisions.length} ` +
    `key decision(s) had been made.`;

  return {
    asOf: asOfIso,
    taskStatuses,
    knownTasks,
    shippedCommits,
    openDocs,
    decisions,
    narrative,
  };
}

/** Build evenly-spaced snapshots for timeline playback (oldest → now). */
export function playback(k: Knowledge, steps = 8): TimelineSnapshot[] {
  const earliest = Math.min(...k.tasks.map((t) => new Date(t.createdAt).getTime()));
  const span = now() - earliest;
  const out: TimelineSnapshot[] = [];
  for (let i = 1; i <= steps; i++) {
    const at = new Date(earliest + (span * i) / steps).toISOString();
    out.push(snapshotAt(k, at));
  }
  return out;
}

/** Flat event stream for the timeline scrubber. */
export interface TimelineEvent {
  date: string;
  type: "task" | "commit" | "doc" | "meeting" | "decision";
  title: string;
  actor: string;
}

export function eventStream(k: Knowledge): TimelineEvent[] {
  const nameOf = (id: string | null) => k.team.find((m) => m.id === id)?.name ?? "System";
  const events: TimelineEvent[] = [];

  for (const t of k.tasks) {
    events.push({ date: t.createdAt, type: "task", title: `Task created: ${t.title}`, actor: nameOf(t.assigneeId) });
    if (t.completedAt) events.push({ date: t.completedAt, type: "task", title: `Completed: ${t.title}`, actor: nameOf(t.assigneeId) });
  }
  for (const c of k.commits) events.push({ date: c.date, type: "commit", title: c.message, actor: nameOf(c.authorId) });
  for (const d of k.docs) events.push({ date: d.createdAt, type: "doc", title: `Doc: ${d.title}`, actor: nameOf(d.authorId) });
  for (const m of k.meetings) {
    events.push({ date: m.date, type: "meeting", title: m.title, actor: "Team" });
    for (const dec of m.decisions) events.push({ date: m.date, type: "decision", title: `Decision: ${dec}`, actor: "Team" });
  }

  return events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}
