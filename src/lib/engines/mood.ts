import type { ContributionScore, Knowledge, MemberHealth } from "@/lib/types";
import {
  clamp,
  daysBetween,
  isOpen,
  isOverdue,
  mean,
  now,
  remainingHours,
  round,
} from "@/lib/engines/utils";

// ─────────────────────────────────────────────────────────────
// TEAM MOOD RADAR + INVISIBLE WORK DETECTOR.
// Mood is triangulated from meeting sentiment, commit cadence, and
// review collaboration. Invisible work credits reviews, docs,
// research, and testing — not just code — so silent contributors
// become visible.
// ─────────────────────────────────────────────────────────────

const WINDOW_DAYS = 14;

/** Lightweight lexical sentiment for meeting notes when none is provided. */
const POS = ["aligned", "energy", "high", "good", "fast", "approved", "shipped", "great", "determined", "win"];
const NEG = ["stuck", "blocked", "frustration", "tired", "risk", "delayed", "concern", "slip", "scope creep", "overloaded"];

export function scoreText(text: string): number {
  const t = text.toLowerCase();
  let s = 0;
  for (const w of POS) if (t.includes(w)) s += 1;
  for (const w of NEG) if (t.includes(w)) s -= 1;
  return clamp(s / 4, -1, 1);
}

function recentMeetingsFor(k: Knowledge, memberId: string) {
  return k.meetings.filter(
    (m) => m.attendeeIds.includes(memberId) && daysBetween(m.date, now()) <= WINDOW_DAYS
  );
}

export function memberHealth(k: Knowledge): MemberHealth[] {
  return k.team.map((m) => {
    const open = k.tasks.filter((t) => t.assigneeId === m.id && isOpen(t));
    const loadRatio = open.reduce((s, t) => s + remainingHours(t), 0) / (m.capacityHoursPerWeek || 40);
    const overdue = open.filter((t) => isOverdue(t)).length;

    const myCommits = k.commits.filter((c) => c.authorId === m.id && daysBetween(c.date, now()) <= WINDOW_DAYS);
    const myReviewsGiven = k.reviews.filter((r) => r.reviewerId === m.id && daysBetween(r.date, now()) <= WINDOW_DAYS);
    const meetings = recentMeetingsFor(k, m.id);

    const sentiment = meetings.length
      ? mean(meetings.map((mt) => (mt.sentiment ?? scoreText(mt.notes))))
      : 0;

    // Collaboration: reviews given + meetings attended, normalized.
    const collaborationIndex = clamp((myReviewsGiven.length * 0.25 + meetings.length * 0.2));

    // Silent contributor: real impact that is mostly NON-code (reviews, docs,
    // research, testing) — the people whose work is easy to overlook.
    const docsAuthored = k.docs.filter((d) => d.authorId === m.id).length;
    const codeOutput = myCommits.filter((c) => ["feature", "fix", "refactor"].includes(c.type)).length;
    const supportOutput = myReviewsGiven.length + docsAuthored + k.commits.filter((c) => c.authorId === m.id && c.type === "test").length;
    const silent = codeOutput <= 1 && supportOutput >= 2;

    // Burnout risk blends overload, overdue pressure, and negative sentiment.
    const burnoutRisk = clamp(
      (clamp(loadRatio - 1, 0, 1.5) / 1.5) * 0.5 +
        clamp(overdue / 3) * 0.3 +
        clamp(-sentiment) * 0.2
    );

    // Health: starts from a realistic baseline and is dragged down by burnout,
    // overload, overdue pressure, and negative sentiment; collaboration gives a
    // small lift. Calibrated so a struggling teammate visibly stands out.
    const healthScore = Math.round(
      clamp(
        0.9 -
          burnoutRisk * 0.5 -
          clamp(loadRatio - 1, 0, 1.5) * 0.18 -
          clamp(overdue / 3) * 0.15 -
          clamp(-sentiment) * 0.18 +
          collaborationIndex * 0.06
      ) * 100
    );

    const signals: string[] = [];
    if (loadRatio > 1.2) signals.push(`Workload ${round(loadRatio, 1)}× capacity`);
    if (overdue) signals.push(`${overdue} overdue task${overdue > 1 ? "s" : ""}`);
    if (sentiment < -0.2) signals.push("Negative tone in recent meetings");
    if (collaborationIndex < 0.2) signals.push("Low collaboration footprint");
    if (silent) signals.push("Silent contributor — high output, low visibility");
    if (signals.length === 0) signals.push("Healthy and steady");

    return {
      memberId: m.id,
      name: m.name,
      role: m.role,
      color: m.color,
      healthScore,
      burnoutRisk: round(burnoutRisk),
      loadRatio: round(loadRatio, 2),
      collaborationIndex: round(collaborationIndex),
      sentiment: round(sentiment),
      signals,
      silent,
    };
  });
}

export function teamHealthScore(k: Knowledge): number {
  return Math.round(mean(memberHealth(k).map((m) => m.healthScore)));
}

export function contributionScores(k: Knowledge): ContributionScore[] {
  return k.team
    .map((m) => {
      const commits = k.commits.filter((c) => c.authorId === m.id);
      const code = commits
        .filter((c) => ["feature", "fix", "refactor"].includes(c.type))
        .reduce((s, c) => s + Math.log2(2 + c.additions + c.deletions), 0);

      const reviews = k.reviews
        .filter((r) => r.reviewerId === m.id)
        .reduce((s, r) => s + 2 + r.comments * 0.6, 0);

      const docs = k.docs.filter((d) => d.authorId === m.id).length * 6;

      const research = k.docs.filter((d) => d.authorId === m.id && d.kind === "research").length * 8;

      const testing =
        commits.filter((c) => c.type === "test").reduce((s, c) => s + 5, 0) +
        k.tasks.filter((t) => t.assigneeId === m.id && t.tags.includes("qa")).length * 4;

      const breakdown = {
        code: round(code, 1),
        reviews: round(reviews, 1),
        docs: round(docs, 1),
        research: round(research, 1),
        testing: round(testing, 1),
      };
      const total = round(Object.values(breakdown).reduce((a, b) => a + b, 0), 1);
      const invisible = total === 0 ? 0 : (reviews + docs + research + testing) / total;

      return {
        memberId: m.id,
        name: m.name,
        color: m.color,
        total,
        breakdown,
        invisibleShare: round(invisible),
      };
    })
    .sort((a, b) => b.total - a.total);
}
