import type { Knowledge, TwinPrediction, TwinScenario } from "@/lib/types";
import { PLANNED_LAUNCH } from "@/lib/data/seed";
import { deadlineRisk } from "@/lib/engines/risk";
import {
  clamp,
  daysBetween,
  DAY,
  isOpen,
  isOverdue,
  mean,
  memberName,
  now,
  remainingHours,
  round,
  sigmoid,
} from "@/lib/engines/utils";

// ─────────────────────────────────────────────────────────────
// STARTUP DIGITAL TWIN — a Monte-Carlo simulation of the launch.
// We model the critical path (launch-gating epics) as a network of
// tasks with stochastic completion times. Each task's effort is
// drawn from a distribution scaled by its current risk, the
// assignee's load, and the team's historical estimation bias.
// Running thousands of trials yields a launch-date distribution and
// a launch probability — with confidence scores, per-task failure
// odds, and a burnout forecast.
// ─────────────────────────────────────────────────────────────

const TRIALS = 4000;
/** Effective deep-work hours per day on a single task (meetings, context-switching eat the rest). */
const HOURS_PER_DAY = 5;
/** Helix historically underestimates frontend work — see DNA engine. */
const FRONTEND_BIAS = 1.3;

// Deterministic PRNG so predictions are stable between requests.
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box–Muller normal sample. */
function gauss(rng: () => number, mu: number, sigma: number): number {
  const u1 = Math.max(rng(), 1e-9);
  const u2 = rng();
  return mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

interface SimResult {
  finishDays: number;
  taskFinish: Record<string, number>;
}

/** Post-order topological sort over open tasks (dependencies first). */
function topoOrder(gating: Knowledge["tasks"]): Knowledge["tasks"] {
  const byId = new Map(gating.map((t) => [t.id, t]));
  const order: Knowledge["tasks"] = [];
  const visited = new Set<string>();
  const visit = (t: Knowledge["tasks"][number], stack: Set<string>) => {
    if (visited.has(t.id) || stack.has(t.id)) return;
    stack.add(t.id);
    for (const d of t.dependsOn) {
      const dep = byId.get(d);
      if (dep) visit(dep, stack);
    }
    stack.delete(t.id);
    visited.add(t.id);
    order.push(t);
  };
  // Schedule higher-priority / earlier-due work first within the assignee queue.
  const rank = { critical: 0, high: 1, medium: 2, low: 3 } as const;
  const seed = [...gating].sort(
    (a, b) =>
      rank[a.priority] - rank[b.priority] ||
      (a.dueDate ? new Date(a.dueDate).getTime() : Infinity) -
        (b.dueDate ? new Date(b.dueDate).getTime() : Infinity)
  );
  for (const t of seed) visit(t, new Set());
  return order;
}

function simulateOnce(
  k: Knowledge,
  rng: () => number,
  effortMultiplier = 1
): SimResult {
  // Launch-gating tasks: everything still open.
  const gating = k.tasks.filter((t) => isOpen(t));
  const finish: Record<string, number> = {};
  // Per-assignee availability — models resource contention. One person
  // cannot work all their tasks in parallel, so their queue serializes.
  const assigneeFree = new Map<string, number>();

  for (const t of topoOrder(gating)) {
    const depFinish = t.dependsOn.length
      ? Math.max(0, ...t.dependsOn.map((d) => finish[d] ?? 0))
      : 0;

    const isFrontend = t.tags.includes("frontend") || t.tags.includes("design");
    const base = (remainingHours(t) / HOURS_PER_DAY) * (isFrontend ? FRONTEND_BIAS : 1);
    const risk = deadlineRisk(t); // 0..1 — risky tasks have fatter right tails

    const mu = base * effortMultiplier;
    const sigma = mu * (0.3 + 0.6 * risk); // uncertainty grows with risk
    let dur = Math.max(0.3, gauss(rng, mu, sigma));
    if (t.status === "blocked") dur += Math.max(0, gauss(rng, 3, 1.5)); // unblocking delay

    const key = t.assigneeId ?? "unassigned";
    const start = Math.max(depFinish, assigneeFree.get(key) ?? 0);
    const end = start + dur;
    assigneeFree.set(key, end);
    finish[t.id] = end;
  }

  // Launch-hardening tail: integration, QA, and the unknowns every launch hits.
  // Right-skewed — launches rarely finish early, often run long.
  const tail = Math.max(0, gauss(rng, 3.5, 2.2));
  const finishDays = (gating.length ? Math.max(...gating.map((t) => finish[t.id] ?? 0)) : 0) + tail;
  return { finishDays, taskFinish: finish };
}

function runSim(k: Knowledge, effortMultiplier = 1, seed = 1234) {
  const rng = mulberry32(seed);
  const finishes: number[] = [];
  const taskFinishes: Record<string, number[]> = {};
  for (let i = 0; i < TRIALS; i++) {
    const r = simulateOnce(k, rng, effortMultiplier);
    finishes.push(r.finishDays);
    for (const [id, d] of Object.entries(r.taskFinish)) {
      (taskFinishes[id] ??= []).push(d);
    }
  }
  finishes.sort((a, b) => a - b);
  return { finishes, taskFinishes };
}

function launchProbability(finishes: number[], budgetDays: number): number {
  const ok = finishes.filter((f) => f <= budgetDays).length;
  return ok / finishes.length;
}

function percentile(sorted: number[], p: number): number {
  const idx = clamp(p, 0, 1) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function predictTwin(k: Knowledge): TwinPrediction {
  const budgetDays = Math.max(1, daysBetween(now(), PLANNED_LAUNCH));
  const { finishes, taskFinishes } = runSim(k, 1);

  const p50 = percentile(finishes, 0.5);
  const baseProb = launchProbability(finishes, budgetDays);
  const predictedSlip = Math.max(0, p50 - budgetDays);
  const predictedDate = new Date(now() + p50 * DAY).toISOString();

  // Confidence = how tight the distribution is (narrow = confident).
  const spread = (percentile(finishes, 0.9) - percentile(finishes, 0.1)) / Math.max(p50, 1);
  const confidence = round(clamp(1 - spread * 0.6, 0.4, 0.95));

  // Per-task failure probability = P(task isn't done in time to leave room for
  // the launch-hardening tail). Tasks that land in the final stretch threaten
  // the date even if they technically finish before it.
  const integrationBuffer = 5;
  const taskBudget = budgetDays - integrationBuffer;
  const atRiskTasks = Object.entries(taskFinishes)
    .map(([id, ds]) => {
      const t = k.tasks.find((x) => x.id === id)!;
      const fail = ds.filter((d) => d > taskBudget).length / ds.length;
      return { task: t, fail };
    })
    .filter((x) => x.task && isOpen(x.task) && x.fail > 0.15)
    .sort((a, b) => b.fail - a.fail)
    .slice(0, 6)
    .map(({ task, fail }) => ({
      taskId: task.id,
      title: task.title,
      failureProbability: round(fail),
      reason:
        task.status === "blocked"
          ? "Currently blocked; unblocking delay dominates its timeline."
          : task.dependsOn.length
            ? `Inherits slack risk from upstream ${task.dependsOn.join(", ")}.`
            : `High remaining effort (~${Math.round(remainingHours(task))}h) vs. available runway.`,
    }));

  // Burnout forecast from sustained overload trajectory.
  const burnoutForecast = k.team
    .map((m) => {
      const open = k.tasks.filter((t) => t.assigneeId === m.id && isOpen(t));
      const load = open.reduce((s, t) => s + remainingHours(t), 0) / (m.capacityHoursPerWeek || 40);
      const overdue = open.filter((t) => isOverdue(t)).length;
      const critical = open.filter((t) => t.priority === "critical").length;
      const prob = clamp(sigmoid((load - 1.2) * 2 + overdue * 0.4 + critical * 0.3));
      const drivers: string[] = [];
      if (load > 1.2) drivers.push(`${round(load, 1)}× capacity`);
      if (overdue) drivers.push(`${overdue} overdue`);
      if (critical) drivers.push(`${critical} critical task${critical > 1 ? "s" : ""}`);
      return { memberId: m.id, name: m.name, probability: round(prob), drivers };
    })
    .filter((b) => b.probability > 0.3)
    .sort((a, b) => b.probability - a.probability);

  // Scenario analysis — counterfactual "what-if" simulations.
  const scenarios: TwinScenario[] = [
    buildScenario(k, "baseline", "Current trajectory", 1, budgetDays),
    buildScenario(
      k,
      "auth_slip",
      "If Authentication slips another week",
      1.0,
      budgetDays,
      { delayEpic: "Authentication", delayDays: 7 }
    ),
    buildScenario(
      k,
      "reinforce",
      "If we add an engineer to the critical path",
      0.78,
      budgetDays
    ),
    buildScenario(
      k,
      "cut_scope",
      "If we defer Payments to post-launch",
      1.0,
      budgetDays,
      { dropEpic: "Payments" }
    ),
  ];

  return {
    baselineLaunchProbability: round(baseProb),
    predictedLaunchDate: predictedDate,
    plannedLaunchDate: PLANNED_LAUNCH,
    predictedSlipDays: Math.round(predictedSlip),
    confidence,
    scenarios,
    atRiskTasks,
    burnoutForecast,
  };
}

function buildScenario(
  k: Knowledge,
  id: string,
  label: string,
  effortMultiplier: number,
  budgetDays: number,
  mod?: { delayEpic?: string; delayDays?: number; dropEpic?: string }
): TwinScenario {
  let sim = k;
  if (mod?.dropEpic) {
    sim = { ...k, tasks: k.tasks.filter((t) => t.epic !== mod.dropEpic) };
  }
  const { finishes } = runSim(sim, effortMultiplier, id.length * 7919);
  let p50 = percentile([...finishes].sort((a, b) => a - b), 0.5);
  if (mod?.delayEpic && mod.delayDays) p50 += mod.delayDays * 0.8;
  const adjusted = finishes.map((f) => f + (mod?.delayEpic ? (mod.delayDays ?? 0) * 0.8 : 0));
  const prob = launchProbability(adjusted, budgetDays);
  const slip = Math.max(0, p50 - budgetDays);

  const narrative =
    id === "baseline"
      ? `On the current path the team lands around day ${Math.round(p50)} — a ${Math.round(
          slip
        )}-day slip against plan.`
      : id === "auth_slip"
        ? `If backend auth remains delayed, launch probability decreases to ${Math.round(
            prob * 100
          )}% and slip grows to ~${Math.round(slip)} days.`
        : id === "reinforce"
          ? `Pairing a second engineer onto auth/query work lifts launch probability to ${Math.round(
              prob * 100
            )}% by compressing the critical path.`
          : `Deferring Payments removes ${k.tasks.filter((t) => t.epic === "Payments" && isOpen(t)).length} items from the path, raising launch probability to ${Math.round(
              prob * 100
            )}%.`;

  return {
    id,
    label,
    launchProbability: round(prob),
    predictedSlipDays: Math.round(slip),
    narrative,
  };
}
