import type { Commit } from "@/lib/types";

// ─────────────────────────────────────────────────────────────
// GitHub Memory adapter. Pulls recent commits and normalizes them
// into the knowledge graph, extracting linked task ids (LATENT-12)
// and classifying commit type from the conventional-commit prefix.
// Returns [] when unconfigured so callers can run on seed data.
// ─────────────────────────────────────────────────────────────

const TASK_RE = /\b([A-Z]{2,}-\d+)\b/g;

export function classifyCommit(message: string): Commit["type"] {
  const m = message.toLowerCase();
  if (m.startsWith("feat")) return "feature";
  if (m.startsWith("fix")) return "fix";
  if (m.startsWith("refactor")) return "refactor";
  if (m.startsWith("docs")) return "docs";
  if (m.startsWith("test")) return "test";
  return "chore";
}

export function extractTaskIds(message: string): string[] {
  return Array.from(new Set(message.match(TASK_RE) ?? []));
}

export async function fetchGithubCommits(): Promise<Commit[]> {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO;
  if (!token || !repo) return [];

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/commits?per_page=50`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
      // Avoid Next caching stale commit history.
      cache: "no-store",
    });
    if (!res.ok) return [];
    const payload = (await res.json()) as any[];

    return payload.map((c) => {
      const message: string = c.commit?.message ?? "";
      return {
        id: (c.sha as string)?.slice(0, 7) ?? "unknown",
        authorId: c.author?.login ? `gh_${c.author.login}` : "unknown",
        message: message.split("\n")[0],
        date: c.commit?.author?.date ?? new Date().toISOString(),
        additions: c.stats?.additions ?? 0,
        deletions: c.stats?.deletions ?? 0,
        filesChanged: c.files?.length ?? 0,
        linkedTaskIds: extractTaskIds(message),
        type: classifyCommit(message),
      } satisfies Commit;
    });
  } catch {
    return [];
  }
}
