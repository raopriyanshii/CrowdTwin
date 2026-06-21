"use client";

import { useApi } from "@/lib/use-api";
import type { ContributionScore, MemberHealth } from "@/lib/types";
import { GlassCard, CardTitle } from "@/components/ui/glass-card";
import { PageHeader } from "@/components/ui/page-header";
import { Avatar, Badge, Progress, ScoreRing, Spinner } from "@/components/ui/primitives";
import { healthColor } from "@/lib/utils";
import { EyeOff, Heart, Smile, Frown, Meh } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface MoodResp {
  teamHealthScore: number;
  members: MemberHealth[];
  contributions: ContributionScore[];
}

function moodIcon(s: number) {
  if (s > 0.2) return <Smile className="h-4 w-4 text-neon-lime" />;
  if (s < -0.2) return <Frown className="h-4 w-4 text-neon-rose" />;
  return <Meh className="h-4 w-4 text-neon-amber" />;
}

export default function TeamHealthPage() {
  const { data, loading } = useApi<MoodResp>("/api/mood");

  const radarData =
    data?.members.map((m) => ({
      member: m.name.split(" ")[0],
      Health: m.healthScore,
      Collaboration: Math.round(m.collaborationIndex * 100),
      Mood: Math.round((m.sentiment + 1) * 50),
    })) ?? [];

  const contribData =
    data?.contributions.map((c) => ({
      name: c.name.split(" ")[0],
      Code: c.breakdown.code,
      Reviews: c.breakdown.reviews,
      Docs: c.breakdown.docs,
      Research: c.breakdown.research,
      Testing: c.breakdown.testing,
    })) ?? [];

  return (
    <div>
      <PageHeader
        title="Team Health"
        subtitle="The Mood Radar reads sentiment, cadence, and collaboration to spot burnout and silent contributors. The Invisible Work Detector credits reviews, docs, research, and testing — not just code."
        badge={<Badge color="#a3e635">Mood Radar</Badge>}
      />

      {loading || !data ? (
        <div className="py-20 text-center"><Spinner label="Reading the team's signals…" /></div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          <GlassCard className="lg:col-span-3 flex flex-col items-center" glow="#a3e635">
            <CardTitle icon={<Heart className="h-4 w-4" />}>Team Health Score</CardTitle>
            <ScoreRing value={data.teamHealthScore} color={healthColor(data.teamHealthScore)} label="/ 100" size={150} />
          </GlassCard>

          <GlassCard className="lg:col-span-9" delay={0.05}>
            <CardTitle>Health · Collaboration · Mood</CardTitle>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData} outerRadius={90}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="member" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <Radar name="Health" dataKey="Health" stroke="#a3e635" fill="#a3e635" fillOpacity={0.25} />
                <Radar name="Collaboration" dataKey="Collaboration" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.2} />
                <Radar name="Mood" dataKey="Mood" stroke="#ec4899" fill="#ec4899" fillOpacity={0.15} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ background: "#0f1320", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }} />
              </RadarChart>
            </ResponsiveContainer>
          </GlassCard>

          {/* Member health cards */}
          {data.members.map((m, i) => (
            <GlassCard key={m.memberId} className="lg:col-span-4" delay={i * 0.04}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar initials={m.name.split(" ").map((w) => w[0]).join("")} color={m.color} />
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      {m.name} {m.silent && <Badge color="#a855f7"><EyeOff className="mr-1 inline h-3 w-3" />silent</Badge>}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{m.role}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold" style={{ color: healthColor(m.healthScore) }}>{m.healthScore}</div>
                  <div className="flex items-center justify-end gap-1 text-[11px] text-muted-foreground">{moodIcon(m.sentiment)} mood</div>
                </div>
              </div>

              <div className="mt-3 space-y-2 text-xs">
                <Row label="Burnout risk" value={`${Math.round(m.burnoutRisk * 100)}%`} pct={m.burnoutRisk * 100} color="#fb7185" />
                <Row label="Workload" value={`${m.loadRatio}×`} pct={Math.min(m.loadRatio * 100, 100)} color={m.loadRatio > 1.2 ? "#fbbf24" : m.color} />
                <Row label="Collaboration" value={`${Math.round(m.collaborationIndex * 100)}%`} pct={m.collaborationIndex * 100} color="#22d3ee" />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {m.signals.map((s) => <Badge key={s} color="#94a3b8">{s}</Badge>)}
              </div>
            </GlassCard>
          ))}

          {/* Invisible work */}
          <GlassCard className="lg:col-span-12" delay={0.1}>
            <CardTitle icon={<EyeOff className="h-4 w-4" />}>Invisible Work Detector — Contribution Mix</CardTitle>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={contribData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ background: "#0f1320", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }}
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Code" stackId="a" fill="#a855f7" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Reviews" stackId="a" fill="#22d3ee" />
                <Bar dataKey="Docs" stackId="a" fill="#fbbf24" />
                <Bar dataKey="Research" stackId="a" fill="#a3e635" />
                <Bar dataKey="Testing" stackId="a" fill="#ec4899" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {data.contributions.map((c) => (
                <div key={c.memberId} className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5 text-center">
                  <div className="text-xs text-muted-foreground">{c.name.split(" ")[0]}</div>
                  <div className="text-lg font-bold" style={{ color: c.color }}>{Math.round(c.invisibleShare * 100)}%</div>
                  <div className="text-[10px] text-muted-foreground">invisible work</div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, pct, color }: { label: string; value: string; pct: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between"><span className="text-muted-foreground">{label}</span><span className="tabular-nums">{value}</span></div>
      <Progress value={pct} color={color} />
    </div>
  );
}
