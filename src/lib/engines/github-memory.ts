import type { Commit, Knowledge } from "@/lib/types";
import { daysBetween, now } from "@/lib/engines/utils";

// ─────────────────────────────────────────────────────────────
// GITHUB MEMORY — links commits to tasks and auto-generates
// changelogs grouped into Features / Fixes / Refactors / Tech debt.
// ─────────────────────────────────────────────────────────────

export interface Changelog {
  range: string;
  features: string[];
  fixes: string[];
  refactors: string[];
  techDebt: string[];
  docs: string[];
  stats: { commits: number; additions: number; deletions: number; contributors: number };
}

function pretty(c: Commit, k: Knowledge): string {
  const author = k.team.find((m) => m.id === c.authorId)?.name ?? c.authorId;
  const tasks = c.linkedTaskIds.length ? ` (${c.linkedTaskIds.join(", ")})` : "";
  // Strip conventional-commit prefix for a clean changelog line.
  const msg = c.message.replace(/^\w+(\([^)]+\))?:\s*/, "");
  return `${msg}${tasks} — ${author}`;
}

export function buildChangelog(k: Knowledge, sinceDays = 14): Changelog {
  const commits = k.commits
    .filter((c) => daysBetween(c.date, now()) <= sinceDays)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const features: string[] = [];
  const fixes: string[] = [];
  const refactors: string[] = [];
  const techDebt: string[] = [];
  const docs: string[] = [];

  for (const c of commits) {
    const line = pretty(c, k);
    if (c.type === "feature") features.push(line);
    else if (c.type === "fix") fixes.push(line);
    else if (c.type === "refactor") refactors.push(line);
    else if (c.type === "docs") docs.push(line);
    else techDebt.push(line);
  }

  // Heuristic tech-debt callouts: large deletions or many rejected reviews.
  const churny = commits.filter((c) => c.deletions > 80);
  for (const c of churny) {
    const note = `High-churn change in ${c.linkedTaskIds.join(", ") || c.id} (${c.deletions} deletions) — watch for regressions.`;
    if (!techDebt.includes(note)) techDebt.push(note);
  }

  return {
    range: `last ${sinceDays} days`,
    features,
    fixes,
    refactors,
    techDebt,
    docs,
    stats: {
      commits: commits.length,
      additions: commits.reduce((s, c) => s + c.additions, 0),
      deletions: commits.reduce((s, c) => s + c.deletions, 0),
      contributors: new Set(commits.map((c) => c.authorId)).size,
    },
  };
}

export function changelogMarkdown(cl: Changelog): string {
  const section = (title: string, items: string[]) =>
    items.length ? `### ${title}\n${items.map((i) => `- ${i}`).join("\n")}\n` : "";
  return [
    `## Changelog (${cl.range})`,
    `> ${cl.stats.commits} commits · +${cl.stats.additions}/-${cl.stats.deletions} · ${cl.stats.contributors} contributors`,
    "",
    section("✨ Features", cl.features),
    section("🐛 Fixes", cl.fixes),
    section("♻️ Refactors", cl.refactors),
    section("📝 Docs", cl.docs),
    section("⚠️ Tech Debt", cl.techDebt),
  ]
    .filter(Boolean)
    .join("\n");
}
