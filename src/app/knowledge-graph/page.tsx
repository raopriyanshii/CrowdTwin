"use client";

import { useMemo, useState } from "react";
import { useApi } from "@/lib/use-api";
import { jsonFetch } from "@/lib/utils";
import type { KnowledgeGraph } from "@/lib/types";
import { GlassCard, CardTitle } from "@/components/ui/glass-card";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, Spinner } from "@/components/ui/primitives";
import { Brain, Send, Sparkles } from "lucide-react";

interface KnowledgeResp {
  graph: KnowledgeGraph;
  status: Record<string, boolean>;
  counts: Record<string, number>;
}

interface BrainResp {
  answer: string;
  citations: { id: string; kind: string }[];
  provider: string;
}

const TYPE_COLOR: Record<string, string> = {
  member: "#22d3ee",
  task: "#a855f7",
  epic: "#ec4899",
  commit: "#a3e635",
  doc: "#fbbf24",
  meeting: "#fb7185",
};

const SUGGESTIONS = [
  "Why is authentication delayed?",
  "What changed this week?",
  "Who is overloaded?",
];

export default function KnowledgeGraphPage() {
  const { data, loading } = useApi<KnowledgeResp>("/api/knowledge");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<BrainResp | null>(null);
  const [asking, setAsking] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);

  const layout = useMemo(() => computeLayout(data?.graph), [data]);

  const ask = async (q: string) => {
    if (!q.trim()) return;
    setAsking(true);
    setAnswer(null);
    try {
      const res = await jsonFetch<BrainResp>("/api/brain", { method: "POST", body: JSON.stringify({ question: q }) });
      setAnswer(res);
    } finally {
      setAsking(false);
    }
  };

  const cited = new Set(answer?.citations.map((c) => c.id) ?? []);

  return (
    <div>
      <PageHeader
        title="Knowledge Graph"
        subtitle="The AI Project Brain. Every task, doc, commit, meeting, and teammate is one connected graph — queryable in natural language with RAG."
        badge={<Badge color="#22d3ee">RAG</Badge>}
      />

      {loading || !data ? (
        <div className="py-20 text-center"><Spinner label="Assembling the knowledge graph…" /></div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Ask the brain */}
          <GlassCard strong className="lg:col-span-3" glow="#22d3ee">
            <CardTitle icon={<Brain className="h-4 w-4" />}>Ask the Project Brain</CardTitle>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && ask(question)}
                placeholder="Why is authentication delayed?"
                className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm outline-none focus:border-neon-cyan/50"
              />
              <button
                onClick={() => ask(question)}
                disabled={asking}
                className="flex items-center justify-center gap-2 rounded-xl border border-neon-cyan/40 bg-neon-cyan/15 px-5 py-2.5 text-sm font-medium text-neon-cyan transition hover:bg-neon-cyan/25 disabled:opacity-50"
              >
                <Send className="h-4 w-4" /> Ask
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => { setQuestion(s); ask(s); }}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>

            {asking && <div className="mt-4"><Spinner label="Retrieving context & reasoning…" /></div>}
            {answer && (
              <div className="mt-4 animate-fade-in rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-widest text-neon-cyan">
                  <Sparkles className="h-3.5 w-3.5" /> Answer
                  <Badge color="#94a3b8">{answer.provider}</Badge>
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{answer.answer}</p>
                {answer.citations.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="text-[11px] text-muted-foreground">sources:</span>
                    {answer.citations.map((c) => (
                      <Badge key={c.id} color={TYPE_COLOR[c.kind] ?? "#94a3b8"}>{c.id}</Badge>
                    ))}
                  </div>
                )}
              </div>
            )}
          </GlassCard>

          {/* Graph viz */}
          <GlassCard className="lg:col-span-2" delay={0.05}>
            <CardTitle>Graph · {data.counts.tasks + data.counts.commits + data.counts.docs} nodes</CardTitle>
            <div className="overflow-hidden rounded-xl">
              <svg viewBox="0 0 600 460" className="w-full">
                {layout.edges.map((e, i) => (
                  <line
                    key={i}
                    x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
                    stroke={hovered && (e.source === hovered || e.target === hovered) ? "#22d3ee" : "rgba(255,255,255,0.07)"}
                    strokeWidth={hovered && (e.source === hovered || e.target === hovered) ? 1.4 : 0.6}
                  />
                ))}
                {layout.nodes.map((n) => {
                  const isCited = cited.has(n.id);
                  const color = TYPE_COLOR[n.type] ?? "#94a3b8";
                  return (
                    <g
                      key={n.id}
                      transform={`translate(${n.x},${n.y})`}
                      onMouseEnter={() => setHovered(n.id)}
                      onMouseLeave={() => setHovered(null)}
                      className="cursor-pointer"
                    >
                      <circle
                        r={n.r + (isCited ? 3 : 0)}
                        fill={color}
                        fillOpacity={isCited ? 0.9 : 0.5}
                        stroke={isCited ? "#fff" : color}
                        strokeWidth={isCited ? 1.5 : 0.5}
                        style={isCited ? { filter: `drop-shadow(0 0 6px ${color})` } : undefined}
                      />
                      {(hovered === n.id || isCited) && (
                        <text x={n.r + 4} y={3} fontSize={9} fill="#e2e8f0">{n.label.slice(0, 24)}</text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="mt-2 flex flex-wrap gap-3">
              {Object.entries(TYPE_COLOR).map(([t, c]) => (
                <span key={t} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} /> {t}
                </span>
              ))}
            </div>
          </GlassCard>

          {/* Counts + integration status */}
          <GlassCard delay={0.1}>
            <CardTitle>Sources</CardTitle>
            <div className="space-y-2">
              {Object.entries(data.counts).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between text-sm">
                  <span className="capitalize text-muted-foreground">{k}</span>
                  <span className="tabular-nums">{v}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-white/10 pt-3">
              <div className="mb-2 text-[11px] uppercase tracking-widest text-muted-foreground">Integrations</div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(data.status).map(([k, on]) => (
                  <Badge key={k} color={on ? "#a3e635" : "#475569"}>
                    {k} {on ? "●" : "○"}
                  </Badge>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                ● live · ○ using seed data. Add keys in <span className="font-mono">.env.local</span> to go live.
              </p>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}

// Deterministic clustered radial layout grouped by node type.
function computeLayout(graph?: KnowledgeGraph) {
  if (!graph) return { nodes: [] as any[], edges: [] as any[] };
  const W = 600, H = 460, cx = W / 2, cy = H / 2;
  const types = ["epic", "member", "task", "commit", "doc", "meeting"];
  const byType = new Map<string, typeof graph.nodes>();
  for (const t of types) byType.set(t, []);
  for (const n of graph.nodes) (byType.get(n.type) ?? byType.set(n.type, []).get(n.type)!)!.push(n);

  const pos = new Map<string, { x: number; y: number; r: number; type: string; label: string; id: string }>();
  types.forEach((type, ti) => {
    const list = byType.get(type) ?? [];
    const clusterAngle = (ti / types.length) * Math.PI * 2;
    const clusterR = type === "epic" ? 70 : 175;
    const ccx = cx + Math.cos(clusterAngle) * clusterR;
    const ccy = cy + Math.sin(clusterAngle) * clusterR;
    const spread = 70;
    list.forEach((n, i) => {
      const a = (i / Math.max(1, list.length)) * Math.PI * 2;
      const rr = list.length > 1 ? spread * (0.4 + (i % 3) * 0.3) : 0;
      pos.set(n.id, {
        id: n.id,
        x: ccx + Math.cos(a) * rr,
        y: ccy + Math.sin(a) * rr,
        r: 3 + n.weight,
        type: n.type,
        label: n.label,
      });
    });
  });

  const nodes = Array.from(pos.values());
  const edges = graph.edges
    .map((e) => {
      const s = pos.get(e.source);
      const t = pos.get(e.target);
      if (!s || !t) return null;
      return { x1: s.x, y1: s.y, x2: t.x, y2: t.y, source: e.source, target: e.target };
    })
    .filter(Boolean) as { x1: number; y1: number; x2: number; y2: number; source: string; target: string }[];

  return { nodes, edges };
}
