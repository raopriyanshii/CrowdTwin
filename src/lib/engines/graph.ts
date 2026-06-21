import type { GraphEdge, GraphNode, Knowledge, KnowledgeGraph } from "@/lib/types";

// ─────────────────────────────────────────────────────────────
// AI PROJECT BRAIN — knowledge graph construction.
// Connects members ↔ tasks ↔ epics ↔ commits ↔ docs ↔ meetings so
// the RAG layer (and the UI) can traverse relationships.
// ─────────────────────────────────────────────────────────────

export function buildGraph(k: Knowledge): KnowledgeGraph {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const add = (n: GraphNode) => {
    if (!nodes.find((x) => x.id === n.id)) nodes.push(n);
  };

  // Members
  for (const m of k.team) add({ id: m.id, label: m.name, type: "member", weight: 3 });

  // Epics
  const epics = Array.from(new Set(k.tasks.map((t) => t.epic)));
  for (const e of epics) add({ id: `epic_${e}`, label: e, type: "epic", weight: 4 });

  // Tasks → epic + assignee
  for (const t of k.tasks) {
    add({ id: t.id, label: t.title, type: "task", weight: t.priority === "critical" ? 3 : 2 });
    edges.push({ source: t.id, target: `epic_${t.epic}`, kind: "belongs_to", weight: 1 });
    if (t.assigneeId) edges.push({ source: t.assigneeId, target: t.id, kind: "owns", weight: 2 });
    for (const dep of t.dependsOn) edges.push({ source: t.id, target: dep, kind: "depends_on", weight: 2 });
  }

  // Commits → author + task
  for (const c of k.commits) {
    add({ id: c.id, label: c.message.slice(0, 40), type: "commit", weight: 1 });
    edges.push({ source: c.authorId, target: c.id, kind: "authored", weight: 1 });
    for (const tid of c.linkedTaskIds) edges.push({ source: c.id, target: tid, kind: "implements", weight: 1 });
  }

  // Docs → author + related tasks
  for (const d of k.docs) {
    add({ id: d.id, label: d.title, type: "doc", weight: 2 });
    edges.push({ source: d.authorId, target: d.id, kind: "wrote", weight: 1 });
    for (const tid of d.relatedTaskIds) edges.push({ source: d.id, target: tid, kind: "documents", weight: 1 });
  }

  // Meetings → attendees
  for (const mt of k.meetings) {
    add({ id: mt.id, label: mt.title, type: "meeting", weight: 1 });
    for (const a of mt.attendeeIds) edges.push({ source: a, target: mt.id, kind: "attended", weight: 1 });
  }

  // Keep only edges whose endpoints exist.
  const ids = new Set(nodes.map((n) => n.id));
  return { nodes, edges: edges.filter((e) => ids.has(e.source) && ids.has(e.target)) };
}
