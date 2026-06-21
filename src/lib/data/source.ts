import type { Knowledge } from "@/lib/types";
import { seedKnowledge } from "@/lib/data/seed";
import { fetchGithubCommits } from "@/lib/integrations/github";
import { fetchNotionTasks } from "@/lib/integrations/notion";

// ─────────────────────────────────────────────────────────────
// Single source of truth for the knowledge graph. Integrations are
// best-effort: when credentials exist we hydrate live data on top of
// the seed graph; otherwise the OS runs fully on seed data so the
// product is demoable offline. Live fetches never throw upward.
// ─────────────────────────────────────────────────────────────

let cache: { data: Knowledge; at: number } | null = null;
const TTL = 60_000;

export async function getKnowledge(opts: { fresh?: boolean } = {}): Promise<Knowledge> {
  if (!opts.fresh && cache && Date.now() - cache.at < TTL) {
    return cache.data;
  }

  // Start from the deterministic seed graph.
  const data: Knowledge = structuredClone(seedKnowledge);

  // Layer live integrations when configured (no-ops without creds).
  const [liveCommits, liveTasks] = await Promise.all([
    fetchGithubCommits().catch(() => []),
    fetchNotionTasks().catch(() => []),
  ]);

  if (liveCommits.length) {
    const seen = new Set(data.commits.map((c) => c.id));
    data.commits.push(...liveCommits.filter((c) => !seen.has(c.id)));
  }
  if (liveTasks.length) {
    const seen = new Set(data.tasks.map((t) => t.id));
    data.tasks.push(...liveTasks.filter((t) => !seen.has(t.id)));
  }

  cache = { data, at: Date.now() };
  return data;
}

export function dataSourceStatus() {
  return {
    notion: Boolean(process.env.NOTION_API_KEY),
    github: Boolean(process.env.GITHUB_TOKEN),
    supabase: Boolean(process.env.SUPABASE_URL),
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
    openai: Boolean(process.env.OPENAI_API_KEY),
  };
}
