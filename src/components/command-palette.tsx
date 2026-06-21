"use client";

import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { NAV } from "@/lib/nav";
import { jsonFetch } from "@/lib/utils";
import { ArrowRight, Sparkles, Terminal, Zap } from "lucide-react";

interface CommandResult {
  kind: string;
  title: string;
  answer: string;
  items?: string[];
}

const QUICK = [
  { cmd: "/what changed", desc: "Ship log for the last 7 days" },
  { cmd: "/who is blocked", desc: "Blocked tasks and owners" },
  { cmd: "/launch readiness", desc: "Digital Twin launch probability" },
  { cmd: "/team health", desc: "Wellbeing across the team" },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CommandResult | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const run = useCallback(async (command: string) => {
    if (!command.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await jsonFetch<CommandResult>("/api/command", {
        method: "POST",
        body: JSON.stringify({ command }),
      });
      setResult(res);
    } catch {
      setResult({ kind: "error", title: "Error", answer: "Something went wrong. Try again." });
    } finally {
      setLoading(false);
    }
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-[12vh] backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl glass-strong"
        onClick={(e) => e.stopPropagation()}
      >
        <Command shouldFilter={false} className="bg-transparent">
          <div className="flex items-center gap-3 border-b border-white/10 px-4">
            <Terminal className="h-4 w-4 text-neon-cyan" />
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              onKeyDown={(e) => {
                if (e.key === "Enter") run(query);
              }}
              placeholder="Ask anything, or type a /command…"
              className="h-14 w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
            />
            <kbd className="rounded bg-white/10 px-2 py-1 text-[10px] text-muted-foreground">ESC</kbd>
          </div>

          <Command.List className="max-h-[50vh] overflow-y-auto scrollbar-thin p-2">
            {loading && (
              <div className="flex items-center gap-2 px-3 py-6 text-sm text-muted-foreground">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-neon-cyan" />
                Thinking…
              </div>
            )}

            {result && !loading && (
              <div className="animate-fade-in rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="mb-1 flex items-center gap-2 text-xs uppercase tracking-widest text-neon-cyan">
                  <Sparkles className="h-3.5 w-3.5" /> {result.title}
                </div>
                <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">{result.answer}</p>
                {result.items && result.items.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {result.items.map((it, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neon-amber" />
                        {it}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {!result && !loading && (
              <>
                <Command.Group heading="Quick commands" className="px-2 py-1.5 text-[11px] uppercase tracking-widest text-muted-foreground">
                  {QUICK.map((q) => (
                    <Command.Item
                      key={q.cmd}
                      value={q.cmd}
                      onSelect={() => {
                        setQuery(q.cmd);
                        run(q.cmd);
                      }}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground/90 data-[selected=true]:bg-white/[0.06]"
                    >
                      <Zap className="h-4 w-4 text-neon-amber" />
                      <span className="font-mono text-neon-cyan">{q.cmd}</span>
                      <span className="text-muted-foreground">— {q.desc}</span>
                    </Command.Item>
                  ))}
                </Command.Group>

                <Command.Group heading="Navigate" className="px-2 py-1.5 text-[11px] uppercase tracking-widest text-muted-foreground">
                  {NAV.map((n) => (
                    <Command.Item
                      key={n.href}
                      value={`go ${n.label}`}
                      onSelect={() => {
                        router.push(n.href);
                        setOpen(false);
                      }}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground/90 data-[selected=true]:bg-white/[0.06]"
                    >
                      <n.icon className="h-4 w-4" style={{ color: n.accent }} />
                      {n.label}
                      <ArrowRight className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
                    </Command.Item>
                  ))}
                </Command.Group>
              </>
            )}
          </Command.List>

          {result && !loading && (
            <button
              onClick={() => {
                setResult(null);
                setQuery("");
              }}
              className="w-full border-t border-white/10 py-2.5 text-xs text-muted-foreground hover:text-foreground"
            >
              Ask something else
            </button>
          )}
        </Command>
      </div>
    </div>
  );
}
