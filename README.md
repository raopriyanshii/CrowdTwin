# 🛰️ LATENT OS X

### An autonomous startup operating system — your AI digital cofounder, built around Notion.

Most teams use Notion as documentation. **LATENT OS X** turns it into a living
operating system that understands what you're building, tracks progress
automatically, detects risk before humans do, and acts like an AI chief of staff.

> Built with Next.js 14 (App Router) · TypeScript · TailwindCSS · Framer Motion ·
> Recharts · Notion API · GitHub API · Claude / OpenAI · Supabase/pgvector ·
> Vercel Cron (Trigger.dev/Inngest-ready).

---

## ✨ What's inside

### Core modules
| Module | What it does | Engine |
| --- | --- | --- |
| **AI Project Brain** | One knowledge graph of tasks, docs, meetings, commits & people. Ask it anything in natural language (RAG). | `lib/engines/graph.ts`, `lib/ai/retrieval.ts` |
| **Founder Copilot** | A daily AI briefing: blockers, risks, delayed tasks, workload & a sprint health score. Runs every morning. | `lib/engines/copilot.ts` |
| **GitHub Memory** | Links commits to tasks and auto-generates changelogs (features / fixes / tech debt). | `lib/engines/github-memory.ts` |

### Hackathon "wow" features
1. **Startup Digital Twin** — a 4,000-trial Monte-Carlo simulation of your launch with launch probability, slip forecast, per-task failure odds & what-if scenarios. *(`lib/engines/twin.ts`)*
2. **Team Mood Radar** — burnout, collaboration & silent-contributor detection from sentiment, cadence & reviews. *(`lib/engines/mood.ts`)*
3. **Time Machine** — reconstruct exactly what the team knew at any past moment; scrub the timeline. *(`lib/engines/timemachine.ts`)*
4. **AI Standup Agent** — Yesterday / Today / Blockers for every teammate, generated from commits & tasks. No manual standups.
5. **Invisible Work Detector** — contribution scores that credit reviews, docs, research & testing.
6. **Founder Crisis Predictor** — deadline, dependency-cascade, burnout, quality & scope risks with confidence scores. *(`lib/engines/risk.ts`)*
7. **Auto PRD Generator** — one line → requirements, DB schema, user stories, API endpoints & tasks (pushable to Notion).
8. **Voice CEO** — speak a command, get a structured Notion task.
9. **AI Debate Room** — Engineer · Designer · PM argue a decision, then converge.
10. **Startup DNA Engine** — learns velocity, estimation bias & cadence into the company's operating memory (*"your team underestimates frontend by ~30%"*).

### UI
Futuristic glassmorphism dashboard with 8 pages — Command Center, Digital Twin,
AI Founder, Time Machine, Risk Map, Team Health, Knowledge Graph, Sprint
Intelligence — plus a Cursor-style **Command Palette** (`⌘K`):

```
/what changed     /who is blocked     /launch readiness     /team health
```

---

## 🚀 Run it

```bash
npm install
npm run dev      # http://localhost:3000
```

**No API keys required.** Out of the box the OS runs on a rich, internally
consistent seed dataset (the fictional startup *Helix*) and a deterministic local
intelligence engine, so every feature is fully demoable offline.

### Go live (optional)
Copy `.env.example` → `.env.local` and add any subset of keys:

- `ANTHROPIC_API_KEY` (default reasoning engine) or `OPENAI_API_KEY`
- `NOTION_API_KEY` + `NOTION_TASKS_DB_ID`
- `GITHUB_TOKEN` + `GITHUB_REPO`
- `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (pgvector embeddings)

Live data is layered on top of the graph; missing integrations gracefully fall
back to seed data.

---

## 🧠 Architecture

```
Notion / GitHub / Supabase ─┐
                            ├─►  Knowledge Graph  ─►  Engines  ─►  API routes  ─►  Glass UI
        Seed data ──────────┘   (lib/data/source)   (lib/engines)   (app/api)      (app/*)
                                                          │
                                          AI layer (Claude → OpenAI → local)
                                              lib/ai/* (RAG, PRD, Debate, Voice)
```

Every engine reasons over the **same normalized graph**, so swapping seed data
for live Notion/GitHub data changes nothing downstream. The AI layer is provider
-abstracted: Claude is the default, OpenAI is a fallback, and a deterministic
local engine guarantees the product always works.

### API surface
`/api/copilot` · `/api/twin` · `/api/risk` · `/api/mood` · `/api/dna` ·
`/api/timemachine` · `/api/github` · `/api/standup` · `/api/knowledge` ·
`/api/brain` · `/api/prd` · `/api/debate` · `/api/voice` · `/api/command` ·
`/api/cron/daily-brief`

---

## ⏰ Automation
`vercel.json` schedules the **Founder Copilot** every morning at 08:00 via Vercel
Cron (`/api/cron/daily-brief`). Swap in Trigger.dev or Inngest for richer
workflows; the report builder is a pure function of the graph.

---

Built for builders. 🛠️
