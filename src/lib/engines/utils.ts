import type { Knowledge, Task } from "@/lib/types";

export const DAY = 24 * 60 * 60 * 1000;

export function now(): number {
  return Date.now();
}

export function daysBetween(a: string | number, b: string | number): number {
  const ta = typeof a === "number" ? a : new Date(a).getTime();
  const tb = typeof b === "number" ? b : new Date(b).getTime();
  return (tb - ta) / DAY;
}

export function clamp(n: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, n));
}

export function round(n: number, dp = 2): number {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

export function pct(n: number): number {
  return Math.round(clamp(n) * 100);
}

/** Logistic squashing for turning raw scores into probabilities. */
export function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

export function mean(xs: number[]): number {
  if (xs.length === 0) return 0;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

export function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}

/** Linear regression slope of y over index — used for velocity / trend. */
export function slope(ys: number[]): number {
  const n = ys.length;
  if (n < 2) return 0;
  const xs = ys.map((_, i) => i);
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return den === 0 ? 0 : num / den;
}

export function memberName(k: Knowledge, id: string | null): string {
  return k.team.find((m) => m.id === id)?.name ?? "Unassigned";
}

export function isOpen(t: Task): boolean {
  return t.status !== "done";
}

export function isOverdue(t: Task, ref = now()): boolean {
  return isOpen(t) && !!t.dueDate && new Date(t.dueDate).getTime() < ref;
}

/** Remaining estimated hours for an open task (never negative). */
export function remainingHours(t: Task): number {
  if (t.status === "done") return 0;
  return Math.max(t.estimateHours - t.loggedHours, t.estimateHours * 0.15);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
