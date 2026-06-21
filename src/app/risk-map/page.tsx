"use client";

import { useApi } from "@/lib/use-api";
import type { RiskFlag } from "@/lib/types";
import { GlassCard, CardTitle } from "@/components/ui/glass-card";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, Progress, Spinner } from "@/components/ui/primitives";
import { severityColor } from "@/lib/utils";
import {
  CalendarClock,
  GitMerge,
  Flame,
  ShieldAlert,
  Layers,
  Users,
  TriangleAlert,
} from "lucide-react";

const CATEGORY = {
  deadline: { label: "Deadline", icon: CalendarClock },
  dependency: { label: "Dependency", icon: GitMerge },
  burnout: { label: "Burnout", icon: Flame },
  quality: { label: "Quality", icon: ShieldAlert },
  scope: { label: "Scope", icon: Layers },
  collaboration: { label: "Collaboration", icon: Users },
} as const;

export default function RiskMapPage() {
  const { data, loading } = useApi<{ risks: RiskFlag[] }>("/api/risk");
  const risks = data?.risks ?? [];

  const counts = risks.reduce<Record<string, number>>((acc, r) => {
    acc[r.severity] = (acc[r.severity] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <PageHeader
        title="Risk Map"
        subtitle="The Founder Crisis Predictor. Bottlenecks, dependency cascades, burnout, and scope blowouts — surfaced with confidence scores before they become incidents."
        badge={<Badge color="#fb7185">Crisis Predictor</Badge>}
      />

      {loading ? (
        <div className="py-20 text-center"><Spinner label="Scanning the graph for forming risks…" /></div>
      ) : (
        <div className="grid gap-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {(["critical", "high", "medium", "low"] as const).map((sev) => (
              <GlassCard key={sev} className="!p-4">
                <div className="text-xs uppercase tracking-widest text-muted-foreground">{sev}</div>
                <div className="mt-1 text-3xl font-bold" style={{ color: severityColor(sev) }}>
                  {counts[sev] ?? 0}
                </div>
              </GlassCard>
            ))}
          </div>

          {risks.length === 0 ? (
            <GlassCard><p className="text-sm text-muted-foreground">No active risks. The ship is steady.</p></GlassCard>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {risks.map((r, i) => {
                const cat = CATEGORY[r.category] ?? { label: r.category, icon: TriangleAlert };
                const Icon = cat.icon;
                const color = severityColor(r.severity);
                return (
                  <GlassCard key={r.id} delay={i * 0.04} glow={r.severity === "critical" ? color : undefined}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${color}1a`, border: `1px solid ${color}44` }}>
                          <Icon className="h-4 w-4" style={{ color }} />
                        </span>
                        <div>
                          <div className="text-sm font-semibold">{r.title}</div>
                          <div className="text-[11px] uppercase tracking-widest text-muted-foreground">{cat.label}</div>
                        </div>
                      </div>
                      <Badge color={color}>{r.severity}</Badge>
                    </div>
                    <p className="mt-3 text-sm text-foreground/85">{r.detail}</p>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex-1"><Progress value={r.confidence * 100} color={color} /></div>
                      <span className="text-xs tabular-nums text-muted-foreground">{Math.round(r.confidence * 100)}% confidence</span>
                    </div>
                    {r.relatedTaskIds.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {r.relatedTaskIds.slice(0, 6).map((t) => (
                          <Badge key={t} color="#94a3b8">{t}</Badge>
                        ))}
                      </div>
                    )}
                  </GlassCard>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
