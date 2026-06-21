import type { Knowledge } from "@/lib/types";

// ─────────────────────────────────────────────────────────────
// Lightweight retrieval for the AI Project Brain (RAG).
// In production this is backed by pgvector embeddings in Supabase;
// here we use a transparent TF-style lexical ranker over flattened
// graph "documents" so retrieval works with zero external services.
// The interface (retrieve → context) matches the embeddings path.
// ─────────────────────────────────────────────────────────────

export interface RetrievedDoc {
  id: string;
  kind: string;
  text: string;
  score: number;
}

function flatten(k: Knowledge): RetrievedDoc[] {
  const name = (id: string | null) => k.team.find((m) => m.id === id)?.name ?? "Unassigned";
  const docs: RetrievedDoc[] = [];

  for (const t of k.tasks) {
    docs.push({
      id: t.id,
      kind: "task",
      score: 0,
      text: `Task ${t.id}: ${t.title}. Epic: ${t.epic}. Status: ${t.status}. Priority: ${t.priority}. Owner: ${name(
        t.assigneeId
      )}. Estimate ${t.estimateHours}h, logged ${t.loggedHours}h. Due ${t.dueDate ?? "n/a"}. Depends on: ${
        t.dependsOn.join(", ") || "none"
      }. Tags: ${t.tags.join(", ")}.`,
    });
  }
  for (const d of k.docs) {
    docs.push({
      id: d.id,
      kind: "doc",
      score: 0,
      text: `Doc "${d.title}" (${d.kind}) by ${name(d.authorId)}: ${d.summary} Related: ${d.relatedTaskIds.join(", ")}.`,
    });
  }
  for (const m of k.meetings) {
    docs.push({
      id: m.id,
      kind: "meeting",
      score: 0,
      text: `Meeting "${m.title}" on ${m.date}: ${m.notes} Decisions: ${m.decisions.join("; ")}.`,
    });
  }
  for (const c of k.commits) {
    docs.push({
      id: c.id,
      kind: "commit",
      score: 0,
      text: `Commit by ${name(c.authorId)}: ${c.message} (${c.type}, +${c.additions}/-${c.deletions}). Tasks: ${c.linkedTaskIds.join(
        ", "
      )}.`,
    });
  }
  for (const mem of k.team) {
    const open = k.tasks.filter((t) => t.assigneeId === mem.id && t.status !== "done");
    docs.push({
      id: mem.id,
      kind: "member",
      score: 0,
      text: `${mem.name} is ${mem.role}, capacity ${mem.capacityHoursPerWeek}h/wk. Open tasks: ${open
        .map((t) => t.id)
        .join(", ")}.`,
    });
  }
  return docs;
}

const STOP = new Set(["the", "is", "a", "an", "of", "to", "in", "on", "and", "for", "why", "what", "who", "how", "this", "week"]);

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
}

export function retrieve(k: Knowledge, query: string, topK = 8): RetrievedDoc[] {
  const corpus = flatten(k);
  const qTokens = tokens(query);
  if (qTokens.length === 0) return corpus.slice(0, topK);

  // Inverse document frequency weighting.
  const df = new Map<string, number>();
  const docTokens = corpus.map((d) => {
    const tk = tokens(d.text);
    for (const t of new Set(tk)) df.set(t, (df.get(t) ?? 0) + 1);
    return tk;
  });
  const N = corpus.length;
  const idf = (t: string) => Math.log((N + 1) / ((df.get(t) ?? 0) + 1)) + 1;

  corpus.forEach((d, i) => {
    const tk = docTokens[i];
    const tf = new Map<string, number>();
    for (const t of tk) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    for (const q of qTokens) score += (tf.get(q) ?? 0) * idf(q);
    // Small boost for exact id/title mentions.
    if (d.text.toLowerCase().includes(query.toLowerCase())) score += 5;
    d.score = score;
  });

  return corpus
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export function contextBlock(docs: RetrievedDoc[]): string {
  return docs.map((d, i) => `[${i + 1}] (${d.kind}) ${d.text}`).join("\n");
}
