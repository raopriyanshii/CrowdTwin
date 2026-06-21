import type { DnaProfile, Knowledge } from "@/lib/types";
import { clamp, daysBetween, mean, round, slope } from "@/lib/engines/utils";

// ─────────────────────────────────────────────────────────────
// STARTUP DNA ENGINE — the company's operating memory.
// Learns team speed, estimation bias, and cadence from delivery
// history and turns it into a personality profile with predictions
// like "you usually underestimate frontend work by ~30%".
// ─────────────────────────────────────────────────────────────

export function buildDna(k: Knowledge): DnaProfile {
  // Velocity: tasks completed per sprint, trend via regression slope.
  const perSprint = k.sprints.map(
    (s) => s.taskIds.filter((id) => k.tasks.find((t) => t.id === id)?.status === "done").length
  );
  const velocityTrend = round(slope(perSprint), 2);

  // Estimation bias per tag-area: logged vs. estimate on completed work.
  const areas = ["frontend", "backend", "design", "data", "qa"];
  const estimationBias = areas
    .map((area) => {
      const done = k.tasks.filter((t) => t.status === "done" && t.tags.includes(area) && t.estimateHours > 0);
      // Include in-progress overruns for a richer signal.
      const inflight = k.tasks.filter(
        (t) => t.status !== "done" && t.tags.includes(area) && t.loggedHours > t.estimateHours
      );
      const sample = [...done, ...inflight];
      if (sample.length === 0) return null;
      const bias = mean(sample.map((t) => (t.loggedHours - t.estimateHours) / t.estimateHours));
      return { area, biasPercent: Math.round(bias * 100) };
    })
    .filter((x): x is { area: string; biasPercent: number } => !!x && Math.abs(x.biasPercent) >= 5)
    .sort((a, b) => Math.abs(b.biasPercent) - Math.abs(a.biasPercent));

  // Cadence from commit frequency.
  const commitsByDay = new Map<string, number>();
  for (const c of k.commits) {
    const day = new Date(c.date).toDateString();
    commitsByDay.set(day, (commitsByDay.get(day) ?? 0) + 1);
  }
  const activeDays = commitsByDay.size || 1;
  const commitsPerActiveDay = round(k.commits.length / activeDays, 1);
  const cadence =
    commitsPerActiveDay > 2.5
      ? "High-frequency, small-batch shippers"
      : commitsPerActiveDay > 1.2
        ? "Steady daily cadence with mid-size changes"
        : "Burst-oriented — fewer, larger drops";

  // Archetype.
  const avgBias = mean(estimationBias.map((b) => b.biasPercent));
  const archetype =
    velocityTrend > 0.5
      ? "Accelerating builders"
      : avgBias > 20
        ? "Ambitious optimists (chronic under-estimators)"
        : commitsPerActiveDay > 2
          ? "Velocity-driven shippers"
          : "Methodical, quality-first team";

  const strengths: string[] = [];
  if (commitsPerActiveDay > 2) strengths.push("Ships continuously — strong delivery muscle");
  if (k.reviews.filter((r) => r.approved).length / Math.max(1, k.reviews.length) > 0.6)
    strengths.push("Healthy code-review culture");
  const designDone = k.tasks.filter((t) => t.tags.includes("design") && t.status === "done").length;
  if (designDone) strengths.push("Design lands ahead of build");
  if (strengths.length === 0) strengths.push("Resilient under shifting scope");

  const blindSpots: string[] = [];
  const fe = estimationBias.find((b) => b.area === "frontend");
  if (fe && fe.biasPercent > 0) blindSpots.push(`Underestimates frontend work by ~${fe.biasPercent}%`);
  const backend = estimationBias.find((b) => b.area === "backend");
  if (backend && backend.biasPercent > 0) blindSpots.push(`Backend tasks run ~${backend.biasPercent}% over`);
  if (k.tasks.filter((t) => t.status === "blocked").length >= 2)
    blindSpots.push("Dependency chains create recurring blockers");
  if (blindSpots.length === 0) blindSpots.push("Occasional review churn on complex changes");

  const predictions: string[] = [];
  if (fe && fe.biasPercent > 0)
    predictions.push(
      `Based on previous sprints, your team usually underestimates frontend work by ~${fe.biasPercent}%. Pad frontend estimates accordingly.`
    );
  if (velocityTrend <= 0)
    predictions.push("Velocity is flat-to-declining — expect this sprint to deliver no more than last sprint.");
  else predictions.push(`Velocity is trending up (+${velocityTrend} tasks/sprint) — capacity is improving.`);
  predictions.push(
    `At ${commitsPerActiveDay} commits/active-day, expect roughly ${Math.round(commitsPerActiveDay * 5)} commits next week.`
  );

  return {
    archetype,
    velocityTrend,
    estimationBias,
    cadence,
    strengths,
    blindSpots,
    predictions,
  };
}
