"use client";

import { useApi } from "@/lib/use-api";
import type { DnaProfile } from "@/lib/types";
import type { Changelog } from "@/lib/engines/github-memory";
import { GlassCard, CardTitle } from "@/components/ui/glass-card";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, Spinner, Stat } from "@/components/ui/primitives";
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Dna, GitCommit, Lightbulb, ShieldCheck, TrendingUp, Wrench } from "lucide-react";

export default function SprintIntelligencePage() {
  const dna = useApi<DnaProfile>("/api/dna");
  const gh = useApi<{ changelog: Changelog; markdown: string }>("/api/github");

  const biasData =
    dna.data?.estimationBias.map((b) => ({ area: b.area, bias: b.biasPercent })) ?? [];

  return (
    <div>
      <PageHeader
        title="Sprint Intelligence"
        subtitle="The Startup DNA Engine learns your team's speed, estimation bias, and cadence into an operating memory. GitHub Memory turns commits into an automatic changelog."
        badge={<Badge color="#a855f7">DNA Engine</Badge>}
      />

      {dna.loading || !dna.data ? (
        <div className="py-20 text-center"><Spinner label="Learning your startup's DNA…" /></div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* DNA archetype */}
          <GlassCard strong className="lg:col-span-3" glow="#a855f7">
            <CardTitle icon={<Dna className="h-4 w-4" />}>Startup DNA Profile</CardTitle>
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <div className="text-[11px] uppercase tracking-widest text-muted-foreground">Archetype</div>
                <div className="text-xl font-bold text-gradient">{dna.data.archetype}</div>
              </div>
              <Stat
                label="Velocity trend"
                value={`${dna.data.velocityTrend > 0 ? "+" : ""}${dna.data.velocityTrend}/spr`}
                color={dna.data.velocityTrend >= 0 ? "#a3e635" : "#fb7185"}
              />
              <div>
                <div className="text-[11px] uppercase tracking-widest text-muted-foreground">Cadence</div>
                <div className="text-sm text-foreground/90">{dna.data.cadence}</div>
              </div>
            </div>
          </GlassCard>

          {/* Estimation bias */}
          <GlassCard className="lg:col-span-2" delay={0.05}>
            <CardTitle icon={<TrendingUp className="h-4 w-4" />}>Estimation Bias by Area</CardTitle>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={biasData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis type="number" tick={{ fill: "#94a3b8", fontSize: 12 }} unit="%" />
                <YAxis type="category" dataKey="area" tick={{ fill: "#94a3b8", fontSize: 12 }} width={70} />
                <Tooltip
                  contentStyle={{ background: "#0f1320", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }}
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  formatter={(v: number) => [`${v}%`, "over/under"]}
                />
                <ReferenceLine x={0} stroke="rgba(255,255,255,0.3)" />
                <Bar dataKey="bias" radius={[0, 4, 4, 0]}>
                  {biasData.map((b, i) => (
                    <Cell key={i} fill={b.bias > 0 ? "#fb7185" : "#a3e635"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="text-xs text-muted-foreground">Positive = work runs over estimate. Negative = finishes early.</p>
          </GlassCard>

          {/* Predictions */}
          <GlassCard delay={0.1} glow="#fbbf24">
            <CardTitle icon={<Lightbulb className="h-4 w-4" />}>DNA Predictions</CardTitle>
            <ul className="space-y-2.5">
              {dna.data.predictions.map((p, i) => (
                <li key={i} className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm text-foreground/90">{p}</li>
              ))}
            </ul>
          </GlassCard>

          {/* Strengths & blind spots */}
          <GlassCard delay={0.12}>
            <CardTitle icon={<ShieldCheck className="h-4 w-4" />}>Strengths</CardTitle>
            <ul className="space-y-1.5 text-sm">
              {dna.data.strengths.map((s, i) => <li key={i} className="flex gap-2"><span className="text-neon-lime">+</span>{s}</li>)}
            </ul>
          </GlassCard>
          <GlassCard delay={0.14}>
            <CardTitle icon={<Wrench className="h-4 w-4" />}>Blind Spots</CardTitle>
            <ul className="space-y-1.5 text-sm">
              {dna.data.blindSpots.map((s, i) => <li key={i} className="flex gap-2"><span className="text-neon-rose">!</span>{s}</li>)}
            </ul>
          </GlassCard>

          {/* GitHub Memory changelog */}
          <GlassCard delay={0.16}>
            <CardTitle icon={<GitCommit className="h-4 w-4" />}>GitHub Memory</CardTitle>
            {gh.loading || !gh.data ? (
              <Spinner />
            ) : (
              <>
                <div className="mb-3 grid grid-cols-3 gap-2">
                  <Stat label="Commits" value={gh.data.changelog.stats.commits} color="#a855f7" />
                  <Stat label="+lines" value={gh.data.changelog.stats.additions} color="#a3e635" />
                  <Stat label="-lines" value={gh.data.changelog.stats.deletions} color="#fb7185" />
                </div>
                <ChangeSection title="✨ Features" items={gh.data.changelog.features} />
                <ChangeSection title="🐛 Fixes" items={gh.data.changelog.fixes} />
                <ChangeSection title="⚠️ Tech Debt" items={gh.data.changelog.techDebt} />
              </>
            )}
          </GlassCard>
        </div>
      )}
    </div>
  );
}

function ChangeSection({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="mb-3">
      <div className="mb-1 text-xs font-semibold text-foreground/80">{title}</div>
      <ul className="space-y-1">
        {items.slice(0, 5).map((it, i) => (
          <li key={i} className="text-xs text-muted-foreground">• {it}</li>
        ))}
      </ul>
    </div>
  );
}
