"use client";

import { useState } from "react";
import { useApi } from "@/lib/use-api";
import { jsonFetch } from "@/lib/utils";
import type { CopilotReport } from "@/lib/types";
import type { Debate, Prd, Standup, VoiceCommand } from "@/lib/ai/features";
import { GlassCard, CardTitle } from "@/components/ui/glass-card";
import { PageHeader } from "@/components/ui/page-header";
import { Avatar, Badge, Progress, Spinner } from "@/components/ui/primitives";
import { healthColor, severityColor } from "@/lib/utils";
import {
  CalendarDays,
  FileText,
  Mic,
  Sparkles,
  Swords,
  Send,
} from "lucide-react";

const TABS = [
  { id: "copilot", label: "Daily Brief", icon: Sparkles },
  { id: "standup", label: "AI Standup", icon: CalendarDays },
  { id: "prd", label: "PRD Generator", icon: FileText },
  { id: "debate", label: "Debate Room", icon: Swords },
  { id: "voice", label: "Voice CEO", icon: Mic },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function AiFounderPage() {
  const [tab, setTab] = useState<TabId>("copilot");

  return (
    <div>
      <PageHeader
        title="AI Founder"
        subtitle="Your autonomous chief of staff: daily briefings, zero-effort standups, instant PRDs, a multi-agent debate room, and voice-to-task capture."
        badge={<Badge color="#ec4899">Copilot</Badge>}
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm transition ${
                active
                  ? "border-neon-cyan/50 bg-neon-cyan/10 text-foreground"
                  : "border-white/10 bg-white/[0.03] text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "copilot" && <CopilotTab />}
      {tab === "standup" && <StandupTab />}
      {tab === "prd" && <PrdTab />}
      {tab === "debate" && <DebateTab />}
      {tab === "voice" && <VoiceTab />}
    </div>
  );
}

function CopilotTab() {
  const { data, loading } = useApi<CopilotReport>("/api/copilot");
  if (loading || !data) return <Spinner label="Generating the morning brief…" />;
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <GlassCard strong className="lg:col-span-3">
        <CardTitle icon={<Sparkles className="h-4 w-4" />}>
          Morning Brief · {new Date(data.date).toLocaleDateString()}
        </CardTitle>
        <p className="text-sm leading-relaxed text-foreground/90">{data.summary}</p>
      </GlassCard>

      <GlassCard>
        <CardTitle>Blockers</CardTitle>
        {data.blockers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No blockers. 🎉</p>
        ) : (
          <div className="space-y-2">
            {data.blockers.map((b) => (
              <div key={b.taskId} className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                <Badge color="#fb7185">{b.taskId}</Badge>
                <p className="mt-1.5 text-sm">{b.title}</p>
                <p className="text-xs text-muted-foreground">{b.detail}</p>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <GlassCard delay={0.05}>
        <CardTitle>Delayed Tasks</CardTitle>
        <div className="space-y-2">
          {data.delayedTasks.map((t) => (
            <div key={t.taskId} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm">
              <span>{t.title}</span>
              <Badge color="#fbbf24">{t.daysLate}d late</Badge>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard delay={0.1}>
        <CardTitle>Recommendations</CardTitle>
        <ul className="space-y-2">
          {data.recommendations.map((r, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-neon-cyan" />
              {r}
            </li>
          ))}
        </ul>
      </GlassCard>
    </div>
  );
}

function StandupTab() {
  const { data, loading } = useApi<{ standups: Standup[] }>("/api/standup");
  if (loading || !data) return <Spinner label="Compiling standups from commits & tasks…" />;
  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {data.standups.map((s, i) => (
        <GlassCard key={s.memberId} delay={i * 0.04}>
          <CardTitle>{s.name}</CardTitle>
          <Section title="Yesterday" items={s.yesterday} color="#a3e635" />
          <Section title="Today" items={s.today} color="#22d3ee" />
          <Section title="Blockers" items={s.blockers.length ? s.blockers : ["None"]} color="#fb7185" />
        </GlassCard>
      ))}
    </div>
  );
}

function Section({ title, items, color }: { title: string; items: string[]; color: string }) {
  return (
    <div className="mb-3">
      <div className="mb-1 text-[11px] uppercase tracking-widest" style={{ color }}>{title}</div>
      <ul className="space-y-1">
        {items.map((it, i) => (
          <li key={i} className="text-xs text-foreground/85">• {it}</li>
        ))}
      </ul>
    </div>
  );
}

function PrdTab() {
  const [idea, setIdea] = useState("We need an AI chatbot for customer support");
  const [prd, setPrd] = useState<Prd | null>(null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    setPrd(null);
    try {
      const res = await jsonFetch<{ prd: Prd }>("/api/prd", { method: "POST", body: JSON.stringify({ idea }) });
      setPrd(res.prd);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <GlassCard className="lg:col-span-3">
        <CardTitle icon={<FileText className="h-4 w-4" />}>Describe the feature in one line</CardTitle>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && generate()}
            className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm outline-none focus:border-neon-cyan/50"
            placeholder="We need an AI chatbot…"
          />
          <button
            onClick={generate}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl bg-neon-cyan/15 border border-neon-cyan/40 px-5 py-2.5 text-sm font-medium text-neon-cyan transition hover:bg-neon-cyan/25 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" /> Generate PRD
          </button>
        </div>
      </GlassCard>

      {loading && <div className="lg:col-span-3"><Spinner label="Drafting requirements, schema, endpoints & tasks…" /></div>}

      {prd && (
        <>
          <GlassCard strong className="lg:col-span-3" delay={0.05}>
            <CardTitle>{prd.title}</CardTitle>
            <p className="text-sm text-foreground/90">{prd.overview}</p>
          </GlassCard>

          <GlassCard delay={0.1}>
            <CardTitle>User Stories</CardTitle>
            <ul className="space-y-1.5 text-sm">{prd.userStories.map((s, i) => <li key={i}>• {s}</li>)}</ul>
          </GlassCard>

          <GlassCard delay={0.12}>
            <CardTitle>Requirements</CardTitle>
            <ul className="space-y-1.5 text-sm">{prd.requirements.map((s, i) => <li key={i}>• {s}</li>)}</ul>
          </GlassCard>

          <GlassCard delay={0.14}>
            <CardTitle>Generated Tasks → Notion</CardTitle>
            <div className="space-y-2">
              {prd.tasks.map((t, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] p-2.5 text-sm">
                  <span>{t.title}</span>
                  <span className="flex items-center gap-2">
                    <Badge color={severityColor(t.priority === "high" ? "high" : "medium")}>{t.priority}</Badge>
                    <span className="text-xs text-muted-foreground">{t.estimateHours}h</span>
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="lg:col-span-2" delay={0.16}>
            <CardTitle>API Endpoints</CardTitle>
            <div className="space-y-1.5 font-mono text-xs">
              {prd.apiEndpoints.map((e, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-16 font-semibold text-neon-violet">{e.method}</span>
                  <span className="text-neon-cyan">{e.path}</span>
                  <span className="text-muted-foreground">— {e.description}</span>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard delay={0.18}>
            <CardTitle>Database Schema</CardTitle>
            <div className="space-y-3 font-mono text-xs">
              {prd.dbSchema.map((t, i) => (
                <div key={i}>
                  <div className="text-neon-lime">{t.table}</div>
                  {t.columns.map((c, j) => <div key={j} className="pl-3 text-muted-foreground">{c}</div>)}
                </div>
              ))}
            </div>
          </GlassCard>
        </>
      )}
    </div>
  );
}

function DebateTab() {
  const [topic, setTopic] = useState("Should we ship dark mode before launch?");
  const [debate, setDebate] = useState<Debate | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    setDebate(null);
    try {
      const res = await jsonFetch<Debate>("/api/debate", { method: "POST", body: JSON.stringify({ topic }) });
      setDebate(res);
    } finally {
      setLoading(false);
    }
  };

  const roleColor: Record<string, string> = {
    Engineer: "#22d3ee",
    Designer: "#ec4899",
    "Product Manager": "#a855f7",
  };

  return (
    <div className="grid gap-5">
      <GlassCard>
        <CardTitle icon={<Swords className="h-4 w-4" />}>Put a decision to the AI roundtable</CardTitle>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && run()}
            className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm outline-none focus:border-neon-cyan/50"
          />
          <button
            onClick={run}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-neon-violet/40 bg-neon-violet/15 px-5 py-2.5 text-sm font-medium text-neon-violet transition hover:bg-neon-violet/25 disabled:opacity-50"
          >
            <Swords className="h-4 w-4" /> Start Debate
          </button>
        </div>
      </GlassCard>

      {loading && <Spinner label="Engineer, Designer & PM are arguing…" />}

      {debate && (
        <div className="space-y-3">
          {debate.transcript.map((t, i) => (
            <GlassCard key={i} delay={i * 0.06} className="!p-4">
              <div className="flex items-start gap-3">
                <Avatar initials={t.role.split(" ").map((w) => w[0]).join("")} color={roleColor[t.role] ?? "#22d3ee"} />
                <div>
                  <div className="text-xs font-semibold" style={{ color: roleColor[t.role] }}>{t.role}</div>
                  <p className="mt-1 text-sm text-foreground/90">{t.message}</p>
                </div>
              </div>
            </GlassCard>
          ))}
          <GlassCard strong glow="#a3e635">
            <CardTitle>Resolution</CardTitle>
            <p className="text-sm text-foreground/90">{debate.resolution}</p>
          </GlassCard>
        </div>
      )}
    </div>
  );
}

function VoiceTab() {
  const [utterance, setUtterance] = useState("Add dark mode next sprint, high priority");
  const [cmd, setCmd] = useState<VoiceCommand | null>(null);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);

  const parse = async (text: string) => {
    setLoading(true);
    setCmd(null);
    try {
      const res = await jsonFetch<{ command: VoiceCommand }>("/api/voice", {
        method: "POST",
        body: JSON.stringify({ utterance: text }),
      });
      setCmd(res.command);
    } finally {
      setLoading(false);
    }
  };

  // Browser speech recognition (graceful: falls back to typed input).
  const listen = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert("Speech recognition isn't available in this browser — type your command instead.");
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onresult = (e: any) => {
      const text = e.results[0][0].transcript;
      setUtterance(text);
      parse(text);
    };
    rec.start();
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <GlassCard>
        <CardTitle icon={<Mic className="h-4 w-4" />}>Speak or type a command</CardTitle>
        <div className="flex flex-col gap-3">
          <button
            onClick={listen}
            className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full border transition ${
              listening
                ? "animate-pulse-glow border-neon-rose/60 bg-neon-rose/20"
                : "border-neon-cyan/40 bg-neon-cyan/10 hover:bg-neon-cyan/20"
            }`}
          >
            <Mic className="h-9 w-9" style={{ color: listening ? "#fb7185" : "#22d3ee" }} />
          </button>
          <p className="text-center text-xs text-muted-foreground">
            {listening ? "Listening…" : "Tap to talk, or type below"}
          </p>
          <div className="flex gap-2">
            <input
              value={utterance}
              onChange={(e) => setUtterance(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && parse(utterance)}
              className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm outline-none focus:border-neon-cyan/50"
            />
            <button
              onClick={() => parse(utterance)}
              className="rounded-xl border border-neon-cyan/40 bg-neon-cyan/15 px-4 text-neon-cyan"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </GlassCard>

      <GlassCard delay={0.05}>
        <CardTitle>Structured task</CardTitle>
        {loading && <Spinner label="Parsing intent…" />}
        {!loading && !cmd && <p className="text-sm text-muted-foreground">Your command will be converted into a Notion task here.</p>}
        {cmd?.task && (
          <div className="animate-fade-in space-y-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-base font-medium">{cmd.task.title}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge color={severityColor(cmd.task.priority === "critical" ? "critical" : cmd.task.priority === "high" ? "high" : "medium")}>
                  {cmd.task.priority}
                </Badge>
                <Badge color="#22d3ee">{cmd.task.epic}</Badge>
                <Badge color="#a855f7">{cmd.task.sprint}</Badge>
                {cmd.task.due && <Badge color="#fbbf24">due {new Date(cmd.task.due).toLocaleDateString()}</Badge>}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              ✓ Ready to sync to Notion. Intent detected: <span className="text-foreground">{cmd.intent}</span>
            </p>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
