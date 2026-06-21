import type { Knowledge } from "@/lib/types";
import { complete, parseJson, activeProvider } from "@/lib/ai/provider";
import { contextBlock, retrieve } from "@/lib/ai/retrieval";
import { detectRisks } from "@/lib/engines/risk";
import { buildCopilotReport } from "@/lib/engines/copilot";
import { memberHealth } from "@/lib/engines/mood";
import { predictTwin } from "@/lib/engines/twin";
import { daysBetween, isOverdue, now } from "@/lib/engines/utils";

// ─────────────────────────────────────────────────────────────
// AI features. Each function builds grounded context from the
// knowledge graph and engines, asks the model, and degrades to a
// deterministic answer when no provider is configured.
// ─────────────────────────────────────────────────────────────

export interface BrainAnswer {
  answer: string;
  citations: { id: string; kind: string }[];
  provider: string;
}

export async function askBrain(k: Knowledge, question: string): Promise<BrainAnswer> {
  const docs = retrieve(k, question, 8);
  const ctx = contextBlock(docs);

  const text = await complete({
    system:
      "You are the AI Project Brain for a startup operating system. Answer the founder's question using ONLY the provided context from their Notion + GitHub knowledge graph. Be concise, specific, and cite task ids. If something is delayed or risky, say why.",
    prompt: `Context:\n${ctx}\n\nQuestion: ${question}`,
    maxTokens: 500,
    temperature: 0.3,
  });

  const answer = text ?? localBrainAnswer(k, question, docs);
  return {
    answer,
    citations: docs.slice(0, 5).map((d) => ({ id: d.id, kind: d.kind })),
    provider: activeProvider(),
  };
}

function localBrainAnswer(k: Knowledge, question: string, docs: ReturnType<typeof retrieve>): string {
  const q = question.toLowerCase();

  if (q.includes("delay") || q.includes("blocked") || q.includes("auth")) {
    const blocked = k.tasks.filter((t) => t.status === "blocked");
    const overdue = k.tasks.filter((t) => isOverdue(t));
    const authTasks = k.tasks.filter((t) => t.epic === "Authentication" && t.status !== "done");
    if (q.includes("auth") && authTasks.length) {
      const blkr = authTasks.find((t) => t.status === "blocked");
      const dep = blkr?.dependsOn
        .map((id) => k.tasks.find((x) => x.id === id))
        .find((d) => d && d.status !== "done");
      return (
        `Authentication is delayed because ${blkr?.id ?? authTasks[0].id} ("${blkr?.title ?? authTasks[0].title}") is ${
          blkr?.status ?? authTasks[0].status
        }` +
        (dep ? `, gated by ${dep.id} ("${dep.title}", ${dep.status}). ` : ". ") +
        `It's owned by ${k.team.find((m) => m.id === authTasks[0].assigneeId)?.name}, who is also carrying the query engine — a load problem. ` +
        `${overdue.filter((t) => t.epic === "Authentication").length} auth task(s) are now past due, making it the launch critical path.`
      );
    }
    return `There are ${blocked.length} blocked and ${overdue.length} overdue tasks. The most urgent: ${overdue
      .slice(0, 3)
      .map((t) => `${t.id} (${Math.round(-daysBetween(now(), t.dueDate!))}d late)`)
      .join(", ")}.`;
  }

  if (q.includes("overload") || q.includes("workload") || q.includes("who is")) {
    const h = memberHealth(k).sort((a, b) => b.loadRatio - a.loadRatio)[0];
    return `${h.name} is the most overloaded at ${h.loadRatio}× weekly capacity (burnout risk ${Math.round(
      h.burnoutRisk * 100
    )}%). Signals: ${h.signals.join("; ")}.`;
  }

  if (q.includes("changed") || q.includes("this week")) {
    const recent = k.commits.filter((c) => daysBetween(c.date, now()) <= 7);
    return `In the last 7 days: ${recent.length} commits shipped. Highlights: ${recent
      .slice(0, 4)
      .map((c) => c.message)
      .join("; ")}.`;
  }

  // Generic: summarize top retrieved context.
  return `Here's what I found:\n${docs
    .slice(0, 4)
    .map((d) => `• ${d.text}`)
    .join("\n")}`;
}

// ─── Auto PRD Generator ──────────────────────────────────────

export interface Prd {
  title: string;
  overview: string;
  userStories: string[];
  requirements: string[];
  dbSchema: { table: string; columns: string[] }[];
  apiEndpoints: { method: string; path: string; description: string }[];
  tasks: { title: string; priority: string; estimateHours: number }[];
}

export async function generatePrd(idea: string): Promise<Prd> {
  const text = await complete({
    system:
      "You are a senior PM + architect. Turn a one-line product idea into a complete PRD. Return JSON with keys: title, overview, userStories (string[]), requirements (string[]), dbSchema ({table, columns[]}[]), apiEndpoints ({method, path, description}[]), tasks ({title, priority, estimateHours}[]).",
    prompt: `Idea: ${idea}`,
    json: true,
    maxTokens: 1600,
  });
  const parsed = parseJson<Prd>(text);
  if (parsed && parsed.tasks) return parsed;
  return localPrd(idea);
}

function localPrd(idea: string): Prd {
  const name = idea.replace(/^we need (an?|to build|a)?/i, "").trim() || "New Feature";
  const Title = name.charAt(0).toUpperCase() + name.slice(1);
  return {
    title: `${Title} — PRD`,
    overview: `Deliver ${name} as a first-class capability. This PRD scopes the user value, data model, API surface, and a sequenced task plan ready to push into Notion.`,
    userStories: [
      `As a user, I can access ${name} from the main navigation.`,
      `As a user, I can configure ${name} to fit my workflow.`,
      `As an admin, I can monitor usage and health of ${name}.`,
    ],
    requirements: [
      `${Title} must be available behind authentication.`,
      `All actions are audit-logged and rate-limited.`,
      `p95 latency under 300ms; graceful degradation on failure.`,
      `Responsive, accessible UI consistent with the design system.`,
    ],
    dbSchema: [
      { table: name.replace(/\s+/g, "_").toLowerCase(), columns: ["id uuid pk", "user_id uuid fk", "config jsonb", "created_at timestamptz", "updated_at timestamptz"] },
      { table: `${name.replace(/\s+/g, "_").toLowerCase()}_events`, columns: ["id uuid pk", "entity_id uuid fk", "type text", "payload jsonb", "created_at timestamptz"] },
    ],
    apiEndpoints: [
      { method: "GET", path: `/api/${name.replace(/\s+/g, "-").toLowerCase()}`, description: `List ${name} resources` },
      { method: "POST", path: `/api/${name.replace(/\s+/g, "-").toLowerCase()}`, description: `Create a ${name} resource` },
      { method: "PATCH", path: `/api/${name.replace(/\s+/g, "-").toLowerCase()}/:id`, description: `Update a ${name} resource` },
      { method: "DELETE", path: `/api/${name.replace(/\s+/g, "-").toLowerCase()}/:id`, description: `Remove a ${name} resource` },
    ],
    tasks: [
      { title: `Design ${name} UX & flows`, priority: "high", estimateHours: 12 },
      { title: `Data model + migrations for ${name}`, priority: "high", estimateHours: 10 },
      { title: `API endpoints for ${name}`, priority: "high", estimateHours: 16 },
      { title: `Frontend for ${name}`, priority: "medium", estimateHours: 20 },
      { title: `Tests + observability for ${name}`, priority: "medium", estimateHours: 10 },
    ],
  };
}

// ─── AI Debate Room ──────────────────────────────────────────

export interface DebateTurn {
  role: "Engineer" | "Designer" | "Product Manager";
  message: string;
}
export interface Debate {
  topic: string;
  transcript: DebateTurn[];
  resolution: string;
}

export async function runDebate(topic: string): Promise<Debate> {
  const text = await complete({
    system:
      "Simulate a product debate between three agents: Engineer (pragmatic, risk-aware), Designer (user-experience focused), and Product Manager (business + prioritization). They should disagree productively, then converge. Return JSON: {transcript: [{role, message}], resolution}. 6 turns total, 2 per role, then a resolution.",
    prompt: `Debate topic: ${topic}`,
    json: true,
    maxTokens: 1200,
    temperature: 0.7,
  });
  const parsed = parseJson<Debate>(text);
  if (parsed && parsed.transcript?.length) return { ...parsed, topic };
  return localDebate(topic);
}

function localDebate(topic: string): Debate {
  return {
    topic,
    transcript: [
      { role: "Product Manager", message: `"${topic}" — let's frame the user problem and the business case before we talk implementation. Who is this for and what does success look like?` },
      { role: "Designer", message: `From a UX angle, this only works if it's discoverable and doesn't add friction. I'd want a single clear entry point and progressive disclosure — not another settings maze.` },
      { role: "Engineer", message: `Feasible, but it touches the data layer. If we do it naively we add latency. I'd scope a thin v1 behind a flag and measure before we generalize.` },
      { role: "Product Manager", message: `Agreed on a thin v1. I'll cut scope to the top user story so we can validate within one sprint.` },
      { role: "Designer", message: `Then I'll design for the happy path first and reuse existing components to keep it consistent and fast to ship.` },
      { role: "Engineer", message: `With reduced scope I can deliver behind a feature flag in ~1 sprint, with metrics so we decide v2 on data.` },
    ],
    resolution: `Ship a flagged v1 covering the top user story this sprint, reusing existing components, instrumented with metrics. Revisit scope expansion once we have real usage data.`,
  };
}

// ─── AI Standup Agent ────────────────────────────────────────

export interface Standup {
  memberId: string;
  name: string;
  yesterday: string[];
  today: string[];
  blockers: string[];
}

export function generateStandups(k: Knowledge): Standup[] {
  return k.team.map((m) => {
    const recentCommits = k.commits
      .filter((c) => c.authorId === m.id && daysBetween(c.date, now()) <= 2)
      .map((c) => c.message.replace(/^\w+(\([^)]+\))?:\s*/, ""));
    const recentReviews = k.reviews.filter((r) => r.reviewerId === m.id && daysBetween(r.date, now()) <= 2);

    const todayTasks = k.tasks.filter((t) => t.assigneeId === m.id && (t.status === "in_progress" || t.status === "todo"));
    const blockers = k.tasks
      .filter((t) => t.assigneeId === m.id && t.status === "blocked")
      .map((t) => {
        const dep = t.dependsOn.map((id) => k.tasks.find((x) => x.id === id)).find((d) => d && d.status !== "done");
        return dep ? `${t.id} blocked by ${dep.id} (${dep.status})` : `${t.id} externally blocked`;
      });

    const yesterday = [
      ...recentCommits.map((c) => `Shipped: ${c}`),
      ...(recentReviews.length ? [`Reviewed ${recentReviews.length} PR(s)`] : []),
    ];

    return {
      memberId: m.id,
      name: m.name,
      yesterday: yesterday.length ? yesterday : ["No tracked activity in the last 2 days"],
      today: todayTasks.slice(0, 3).map((t) => `${t.id}: ${t.title} (${t.status})`),
      blockers: blockers.length ? blockers : [],
    };
  });
}

// ─── Voice CEO — natural language → structured task ───────────

export interface VoiceCommand {
  intent: "create_task" | "reprioritize" | "schedule" | "unknown";
  task?: { title: string; priority: string; due: string | null; epic: string; sprint: string };
  raw: string;
}

export async function parseVoiceCommand(utterance: string): Promise<VoiceCommand> {
  const text = await complete({
    system:
      'Convert a founder\'s spoken command into a structured task. Return JSON: {intent: "create_task"|"reprioritize"|"schedule"|"unknown", task: {title, priority: "low"|"medium"|"high"|"critical", due: ISO date or null, epic, sprint}}.',
    prompt: utterance,
    json: true,
    maxTokens: 300,
  });
  const parsed = parseJson<VoiceCommand>(text);
  if (parsed && parsed.intent) return { ...parsed, raw: utterance };
  return localVoiceParse(utterance);
}

function localVoiceParse(utterance: string): VoiceCommand {
  const u = utterance.toLowerCase();
  const priority = /critical|urgent|asap/.test(u)
    ? "critical"
    : /high|important|priorit/.test(u)
      ? "high"
      : /low|whenever|someday/.test(u)
        ? "low"
        : "medium";
  const sprint = /next sprint/.test(u) ? "Next sprint" : /this sprint|now/.test(u) ? "Current sprint" : "Backlog";

  let due: string | null = null;
  const inDays = u.match(/in (\d+) days?/);
  if (inDays) due = new Date(now() + parseInt(inDays[1]) * 86400000).toISOString();
  else if (/tomorrow/.test(u)) due = new Date(now() + 86400000).toISOString();
  else if (/next week/.test(u)) due = new Date(now() + 7 * 86400000).toISOString();

  const epic = /auth|login/.test(u)
    ? "Authentication"
    : /pay|billing|stripe/.test(u)
      ? "Payments"
      : /dash|chart|metric/.test(u)
        ? "Dashboard"
        : /onboard/.test(u)
          ? "Onboarding"
          : "General";

  const title = utterance
    .replace(/^(add|create|please|let's|we need to|can you)\s+/i, "")
    .replace(/\s+(next sprint|this sprint|asap|tomorrow|next week).*$/i, "")
    .trim();

  return {
    intent: "create_task",
    task: { title: title.charAt(0).toUpperCase() + title.slice(1), priority, due, epic, sprint },
    raw: utterance,
  };
}
