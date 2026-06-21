"use client";

import { useApi } from "@/lib/use-api";
import type { TwinPrediction } from "@/lib/types";
import { GlassCard, CardTitle } from "@/components/ui/glass-card";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, Progress, ScoreRing, Spinner, Stat } from "@/components/ui/primitives";
import { Activity, CalendarClock, Flame, GitFork, Target } from "lucide-react";
import { healthColor } from "@/lib/utils";

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function DigitalTwinPage() {
  const { data, loading } = useApi<TwinPrediction>("/api/twin");

  return (
    <div>
      <PageHeader
        title="Startup Digital Twin"
        subtitle="A Monte-Carlo simulation of your launch. 4,000 trials model the critical path under uncertainty to predict launch probability, slippage, and which tasks may fail."
        badge={<Badge color="#a855f7">Simulation Engine</Badge>}
      />

      {loading || !data ? (
        <div className="py-20 text-center"><Spinner label="Running 4,000 simulations…" /></div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Launch probability hero */}
          <GlassCard strong className="lg:col-span-1 flex flex-col items-center justify-center" glow="#a855f7">
            <CardTitle icon={<Target className="h-4 w-4" />}>Launch Probability</CardTitle>
            <ScoreRing
              value={data.baselineLaunchProbability * 100}
              size={180}
              suffix="%"
              label="on-time"
              color={healthColor(data.baselineLaunchProbability * 100)}
            />
            <p className="mt-3 text-center text-sm text-muted-foreground">
              Model confidence{" "}
              <span className="font-semibold text-foreground">{Math.round(data.confidence * 100)}%</span>
            </p>
          </GlassCard>

          {/* Forecast stats */}
          <GlassCard className="lg:col-span-2" delay={0.05}>
            <CardTitle icon={<CalendarClock className="h-4 w-4" />}>Launch Forecast</CardTitle>
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
              <Stat label="Planned" value={fmt(data.plannedLaunchDate)} color="#22d3ee" />
              <Stat
                label="Predicted"
                value={fmt(data.predictedLaunchDate)}
                color={data.predictedSlipDays > 0 ? "#fb7185" : "#a3e635"}
              />
              <Stat
                label="Slip"
                value={`${data.predictedSlipDays}d`}
                color={data.predictedSlipDays > 5 ? "#fb7185" : "#fbbf24"}
                sub={data.predictedSlipDays > 0 ? "behind plan" : "on track"}
              />
              <Stat label="Confidence" value={`${Math.round(data.confidence * 100)}%`} color="#a855f7" />
            </div>
            <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-foreground/90">
              {data.scenarios[0]?.narrative}
            </div>
          </GlassCard>

          {/* Scenario simulations */}
          <GlassCard className="lg:col-span-2" delay={0.1}>
            <CardTitle icon={<GitFork className="h-4 w-4" />}>What-If Scenarios</CardTitle>
            <div className="space-y-4">
              {data.scenarios.map((s) => (
                <div key={s.id}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="text-foreground/90">{s.label}</span>
                    <span className="font-semibold tabular-nums" style={{ color: healthColor(s.launchProbability * 100) }}>
                      {Math.round(s.launchProbability * 100)}%
                    </span>
                  </div>
                  <Progress value={s.launchProbability * 100} color={healthColor(s.launchProbability * 100)} />
                  <p className="mt-1.5 text-xs text-muted-foreground">{s.narrative}</p>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Burnout forecast */}
          <GlassCard delay={0.15} glow="#fb7185">
            <CardTitle icon={<Flame className="h-4 w-4" />}>Burnout Forecast</CardTitle>
            {data.burnoutForecast.length === 0 ? (
              <p className="text-sm text-muted-foreground">No elevated burnout risk detected. 🌱</p>
            ) : (
              <div className="space-y-3">
                {data.burnoutForecast.map((b) => (
                  <div key={b.memberId} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{b.name}</span>
                      <span
                        className="text-sm font-bold tabular-nums"
                        style={{ color: b.probability > 0.6 ? "#fb7185" : "#fbbf24" }}
                      >
                        {Math.round(b.probability * 100)}%
                      </span>
                    </div>
                    <Progress value={b.probability * 100} color={b.probability > 0.6 ? "#fb7185" : "#fbbf24"} />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {b.drivers.map((d) => (
                        <Badge key={d} color="#fb7185">{d}</Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          {/* At-risk tasks */}
          <GlassCard className="lg:col-span-3" delay={0.2}>
            <CardTitle icon={<Activity className="h-4 w-4" />}>Tasks Most Likely to Fail</CardTitle>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {data.atRiskTasks.map((t) => (
                <div key={t.taskId} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex items-center justify-between">
                    <Badge color="#a855f7">{t.taskId}</Badge>
                    <span
                      className="text-lg font-bold tabular-nums"
                      style={{ color: t.failureProbability > 0.6 ? "#fb7185" : "#fbbf24" }}
                    >
                      {Math.round(t.failureProbability * 100)}%
                    </span>
                  </div>
                  <h4 className="mt-2 text-sm font-medium">{t.title}</h4>
                  <p className="mt-1 text-xs text-muted-foreground">{t.reason}</p>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
