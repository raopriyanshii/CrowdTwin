"use client";

import Link from "next/link";
import { useApi } from "@/lib/use-api";
import type { CopilotReport, TwinPrediction } from "@/lib/types";
import { GlassCard, CardTitle } from "@/components/ui/glass-card";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, Progress, ScoreRing, Spinner } from "@/components/ui/primitives";
import { healthColor, severityColor } from "@/lib/utils";
import {
  ArrowUpRight,
  Activity,
  Gauge,
  Heart,
  ListChecks,
  Sparkles,
  TriangleAlert,
} from "lucide-react";

interface MoodResp {
  teamHealthScore: number;
  members: { memberId: string; name: string; healthScore: number; loadRatio: number; color: string }[];
}

export default function CommandCenter() {
  const copilot = useApi<CopilotReport>("/api/copilot");
  const twin = useApi<TwinPrediction>("/api/twin");
  const mood = useApi<MoodResp>("/api/mood");

  const loading = copilot.loading || twin.loading || mood.loading;

  return (
    <div>
      <PageHeader
        title="Command Center"
        subtitle="Your AI chief of staff. A live read of sprint health, launch probability, team wellbeing, and the risks forming before anyone notices."
        badge={<Badge color="#22d3ee">Helix · Live</Badge>}
      />

      {loading ? (
        <div className="py-20 text-center"><Spinner label="Synthesizing the operating picture…" /></div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Top KPI rings */}
          <GlassCard className="lg:col-span-3 flex flex-col items-center" glow="#22d3ee">
            <CardTitle icon={<Gauge className="h-4 w-4" />}>Sprint Health</CardTitle>
            <ScoreRing
              value={copilot.data?.sprintHealthScore ?? 0}
              color={healthColor(copilot.data?.sprintHealthScore ?? 0)}
              label="/ 100"
            />
          </GlassCard>

          <GlassCard className="lg:col-span-3 flex flex-col items-center" delay={0.05} glow="#a855f7">
            <CardTitle icon={<Activity className="h-4 w-4" />}>Launch Probability</CardTitle>
            <ScoreRing
              value={(twin.data?.baselineLaunchProbability ?? 0) * 100}
              suffix="%"
              color={healthColor((twin.data?.baselineLaunchProbability ?? 0) * 100)}
              label="on-time"
            />
          </GlassCard>

          <GlassCard className="lg:col-span-3 flex flex-col items-center" delay={0.1} glow="#a3e635">
            <CardTitle icon={<Heart className="h-4 w-4" />}>Team Health</CardTitle>
            <ScoreRing
              value={mood.data?.teamHealthScore ?? 0}
              color={healthColor(mood.data?.teamHealthScore ?? 0)}
              label="/ 100"
            />
          </GlassCard>

          <GlassCard className="lg:col-span-3" delay={0.15}>
            <CardTitle icon={<TriangleAlert className="h-4 w-4" />}>Active Risks</CardTitle>
            <div className="text-4xl font-bold text-neon-rose">{copilot.data?.risks.length ?? 0}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {copilot.data?.risks.filter((r) => r.severity === "critical" || r.severity === "high").length ?? 0} high
              severity · {copilot.data?.delayedTasks.length ?? 0} overdue
            </p>
            <Link
              href="/risk-map"
              className="mt-3 inline-flex items-center gap-1 text-xs text-neon-cyan hover:underline"
            >
              Open Risk Map <ArrowUpRight className="h-3 w-3" />
            </Link>
          </GlassCard>

          {/* Founder Copilot brief */}
          <GlassCard className="lg:col-span-7" delay={0.2} strong>
            <CardTitle
              icon={<Sparkles className="h-4 w-4" />}
              action={
                <Link href="/ai-founder" className="text-xs text-neon-cyan hover:underline">
                  Full briefing →
                </Link>
              }
            >
              Founder Copilot — Morning Brief
            </CardTitle>
            <p className="text-sm leading-relaxed text-foreground/90">{copilot.data?.summary}</p>
            <div className="mt-4 space-y-2">
              {copilot.data?.recommendations.map((r, i) => (
                <div key={i} className="flex items-start gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-neon-cyan" style={{ boxShadow: "0 0 8px #22d3ee" }} />
                  {r}
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Top risks */}
          <GlassCard className="lg:col-span-5" delay={0.25}>
            <CardTitle icon={<TriangleAlert className="h-4 w-4" />}>Forming Risks</CardTitle>
            <div className="space-y-2.5">
              {copilot.data?.risks.slice(0, 4).map((r) => (
                <div key={r.id} className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{r.title}</span>
                    <Badge color={severityColor(r.severity)}>{r.severity}</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{r.detail}</p>
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span>confidence</span>
                    <div className="w-20"><Progress value={r.confidence * 100} color={severityColor(r.severity)} /></div>
                    <span>{Math.round(r.confidence * 100)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Workload */}
          <GlassCard className="lg:col-span-7" delay={0.3}>
            <CardTitle icon={<ListChecks className="h-4 w-4" />}>Team Workload</CardTitle>
            <div className="space-y-3">
              {mood.data?.members
                .slice()
                .sort((a, b) => b.loadRatio - a.loadRatio)
                .map((m) => (
                  <div key={m.memberId} className="flex items-center gap-3">
                    <span className="w-28 shrink-0 text-sm" style={{ color: m.color }}>{m.name}</span>
                    <div className="flex-1"><Progress value={Math.min(m.loadRatio * 100, 100)} color={m.loadRatio > 1.2 ? "#fb7185" : m.color} /></div>
                    <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">{m.loadRatio}×</span>
                  </div>
                ))}
            </div>
          </GlassCard>

          {/* Critical-path scenario */}
          <GlassCard className="lg:col-span-5" delay={0.35} glow="#fb7185">
            <CardTitle icon={<Activity className="h-4 w-4" />}>Critical Path</CardTitle>
            <p className="text-sm leading-relaxed text-foreground/90">
              {twin.data?.scenarios.find((s) => s.id === "auth_slip")?.narrative}
            </p>
            <Link
              href="/digital-twin"
              className="mt-4 inline-flex items-center gap-1 text-xs text-neon-cyan hover:underline"
            >
              Explore the Digital Twin <ArrowUpRight className="h-3 w-3" />
            </Link>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
