"use client";

import { useMemo, useState } from "react";
import { useApi } from "@/lib/use-api";
import type { TimelineSnapshot } from "@/lib/types";
import type { TimelineEvent } from "@/lib/engines/timemachine";
import { GlassCard, CardTitle } from "@/components/ui/glass-card";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, Spinner, Stat } from "@/components/ui/primitives";
import { Clock, GitCommit, FileText, Users, Gavel, ListTodo, Rewind } from "lucide-react";

interface TmResp {
  playback: TimelineSnapshot[];
  events: TimelineEvent[];
}

const EVENT_ICON = {
  task: ListTodo,
  commit: GitCommit,
  doc: FileText,
  meeting: Users,
  decision: Gavel,
} as const;

const EVENT_COLOR = {
  task: "#22d3ee",
  commit: "#a855f7",
  doc: "#fbbf24",
  meeting: "#a3e635",
  decision: "#ec4899",
} as const;

export default function TimelinePage() {
  const { data, loading } = useApi<TmResp>("/api/timemachine");
  const [idx, setIdx] = useState(7);

  const snap = data?.playback[Math.min(idx, (data?.playback.length ?? 1) - 1)];
  const cutoff = snap ? new Date(snap.asOf).getTime() : Date.now();

  const visibleEvents = useMemo(
    () => (data?.events ?? []).filter((e) => new Date(e.date).getTime() <= cutoff).reverse(),
    [data, cutoff]
  );

  return (
    <div>
      <PageHeader
        title="Time Machine"
        subtitle="Reconstruct exactly what the team knew at any point in the past. Scrub the timeline to replay tasks, commits, docs, and decisions as they unfolded."
        badge={<Badge color="#fbbf24">Replay</Badge>}
      />

      {loading || !data || !snap ? (
        <div className="py-20 text-center"><Spinner label="Rebuilding the project timeline…" /></div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Scrubber */}
          <GlassCard strong className="lg:col-span-3" glow="#fbbf24">
            <CardTitle icon={<Rewind className="h-4 w-4" />}>
              {`Viewing the project as of ${new Date(snap.asOf).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}`}
            </CardTitle>
            <input
              type="range"
              min={0}
              max={data.playback.length - 1}
              value={idx}
              onChange={(e) => setIdx(Number(e.target.value))}
              className="w-full accent-neon-amber"
            />
            <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
              <span>Project start</span>
              <span>Today</span>
            </div>
            <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-foreground/90">
              {snap.narrative}
            </p>
          </GlassCard>

          {/* Snapshot stats */}
          <GlassCard>
            <CardTitle icon={<Clock className="h-4 w-4" />}>State of Knowledge</CardTitle>
            <div className="grid grid-cols-2 gap-4">
              <Stat label="Known tasks" value={snap.knownTasks} />
              <Stat label="Done" value={snap.taskStatuses.done} color="#a3e635" />
              <Stat label="In progress" value={snap.taskStatuses.in_progress} color="#22d3ee" />
              <Stat label="Blocked" value={snap.taskStatuses.blocked} color="#fb7185" />
              <Stat label="Commits shipped" value={snap.shippedCommits} color="#a855f7" />
              <Stat label="Docs" value={snap.openDocs} color="#fbbf24" />
            </div>
          </GlassCard>

          {/* Decisions known */}
          <GlassCard delay={0.05}>
            <CardTitle icon={<Gavel className="h-4 w-4" />}>Decisions Made By Then</CardTitle>
            {snap.decisions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No decisions recorded yet at this point.</p>
            ) : (
              <ul className="space-y-2">
                {snap.decisions.map((d, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-neon-magenta" />
                    {d}
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>

          {/* Event stream */}
          <GlassCard delay={0.1} className="max-h-[420px] overflow-y-auto scrollbar-thin">
            <CardTitle>Event Stream</CardTitle>
            <div className="relative space-y-3 pl-4">
              <div className="absolute left-[5px] top-1 bottom-1 w-px bg-white/10" />
              {visibleEvents.slice(0, 30).map((e, i) => {
                const Icon = EVENT_ICON[e.type];
                const color = EVENT_COLOR[e.type];
                return (
                  <div key={i} className="relative">
                    <span
                      className="absolute -left-4 top-1 h-2.5 w-2.5 rounded-full"
                      style={{ background: color, boxShadow: `0 0 8px ${color}` }}
                    />
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <Icon className="h-3 w-3" style={{ color }} />
                      {new Date(e.date).toLocaleDateString()} · {e.actor}
                    </div>
                    <div className="text-sm text-foreground/90">{e.title}</div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
