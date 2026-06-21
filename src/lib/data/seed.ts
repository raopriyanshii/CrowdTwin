import type {
  Commit,
  Doc,
  Knowledge,
  Meeting,
  Review,
  Sprint,
  Task,
  TeamMember,
} from "@/lib/types";

// ─────────────────────────────────────────────────────────────
// Seed knowledge graph for "Helix" — a 6-person startup building an
// AI-native analytics product. Dates are anchored relative to the
// current day so "this week" / Time Machine queries always work.
// This dataset is intentionally rich and internally consistent:
// the Authentication epic is genuinely delayed (blocked dependency
// + an overloaded engineer), which the engines will surface.
// ─────────────────────────────────────────────────────────────

const DAY = 24 * 60 * 60 * 1000;

/** ISO date `n` days from now (negative = past). Time zeroed for stability. */
function rel(days: number, hour = 10): string {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  return new Date(d.getTime() + days * DAY).toISOString();
}

export const team: TeamMember[] = [
  { id: "u_maya", name: "Maya Chen", role: "CEO / Product", avatar: "MC", color: "#22d3ee", capacityHoursPerWeek: 30 },
  { id: "u_arjun", name: "Arjun Patel", role: "Backend Lead", avatar: "AP", color: "#a855f7", capacityHoursPerWeek: 40 },
  { id: "u_lina", name: "Lina Schmidt", role: "Frontend Eng", avatar: "LS", color: "#ec4899", capacityHoursPerWeek: 40 },
  { id: "u_dev", name: "Dev Rao", role: "Full-stack Eng", avatar: "DR", color: "#a3e635", capacityHoursPerWeek: 40 },
  { id: "u_sara", name: "Sara Okoye", role: "Designer", avatar: "SO", color: "#fbbf24", capacityHoursPerWeek: 32 },
  { id: "u_tom", name: "Tom Whitfield", role: "QA / Research", avatar: "TW", color: "#fb7185", capacityHoursPerWeek: 36 },
];

export const tasks: Task[] = [
  // ── Authentication epic (DELAYED — the canonical example) ──
  {
    id: "LATENT-1", title: "OAuth2 provider integration", status: "blocked", priority: "critical",
    assigneeId: "u_arjun", epic: "Authentication", estimateHours: 24, loggedHours: 31,
    createdAt: rel(-26), dueDate: rel(-4), completedAt: null,
    dependsOn: ["LATENT-2"], tags: ["security", "backend"],
  },
  {
    id: "LATENT-2", title: "Token rotation & refresh service", status: "in_progress", priority: "critical",
    assigneeId: "u_arjun", epic: "Authentication", estimateHours: 20, loggedHours: 18,
    createdAt: rel(-24), dueDate: rel(-2), completedAt: null,
    dependsOn: [], tags: ["security", "backend"],
  },
  {
    id: "LATENT-3", title: "Login / signup UI", status: "review", priority: "high",
    assigneeId: "u_lina", epic: "Authentication", estimateHours: 16, loggedHours: 21,
    createdAt: rel(-22), dueDate: rel(-1), completedAt: null,
    dependsOn: ["LATENT-1"], tags: ["frontend"],
  },
  {
    id: "LATENT-4", title: "Session middleware & RBAC", status: "todo", priority: "high",
    assigneeId: "u_arjun", epic: "Authentication", estimateHours: 18, loggedHours: 0,
    createdAt: rel(-20), dueDate: rel(3), completedAt: null,
    dependsOn: ["LATENT-2"], tags: ["security", "backend"],
  },

  // ── Payments epic ──
  {
    id: "LATENT-5", title: "Stripe billing integration", status: "in_progress", priority: "high",
    assigneeId: "u_dev", epic: "Payments", estimateHours: 22, loggedHours: 12,
    createdAt: rel(-18), dueDate: rel(5), completedAt: null,
    dependsOn: ["LATENT-4"], tags: ["backend", "payments"],
  },
  {
    id: "LATENT-6", title: "Pricing page & checkout flow", status: "todo", priority: "medium",
    assigneeId: "u_lina", epic: "Payments", estimateHours: 14, loggedHours: 0,
    createdAt: rel(-16), dueDate: rel(8), completedAt: null,
    dependsOn: ["LATENT-5"], tags: ["frontend"],
  },
  {
    id: "LATENT-7", title: "Usage metering pipeline", status: "backlog", priority: "medium",
    assigneeId: "u_dev", epic: "Payments", estimateHours: 26, loggedHours: 0,
    createdAt: rel(-12), dueDate: rel(14), completedAt: null,
    dependsOn: ["LATENT-5"], tags: ["backend", "data"],
  },

  // ── Analytics Dashboard epic ──
  {
    id: "LATENT-8", title: "Realtime metrics charts", status: "in_progress", priority: "high",
    assigneeId: "u_lina", epic: "Dashboard", estimateHours: 20, loggedHours: 14,
    createdAt: rel(-15), dueDate: rel(4), completedAt: null,
    dependsOn: [], tags: ["frontend", "charts"],
  },
  {
    id: "LATENT-9", title: "Query engine for event aggregation", status: "in_progress", priority: "high",
    assigneeId: "u_arjun", epic: "Dashboard", estimateHours: 28, loggedHours: 9,
    createdAt: rel(-14), dueDate: rel(6), completedAt: null,
    dependsOn: [], tags: ["backend", "data"],
  },
  {
    id: "LATENT-10", title: "Dashboard layout & widgets", status: "done", priority: "medium",
    assigneeId: "u_lina", epic: "Dashboard", estimateHours: 12, loggedHours: 16,
    createdAt: rel(-20), dueDate: rel(-8), completedAt: rel(-7),
    dependsOn: [], tags: ["frontend"],
  },

  // ── Onboarding epic ──
  {
    id: "LATENT-11", title: "Guided onboarding wizard", status: "todo", priority: "medium",
    assigneeId: "u_sara", epic: "Onboarding", estimateHours: 16, loggedHours: 0,
    createdAt: rel(-10), dueDate: rel(9), completedAt: null,
    dependsOn: ["LATENT-3"], tags: ["design", "frontend"],
  },
  {
    id: "LATENT-12", title: "Empty states & first-run UX", status: "done", priority: "low",
    assigneeId: "u_sara", epic: "Onboarding", estimateHours: 8, loggedHours: 7,
    createdAt: rel(-18), dueDate: rel(-6), completedAt: rel(-6),
    dependsOn: [], tags: ["design"],
  },

  // ── Infrastructure epic ──
  {
    id: "LATENT-13", title: "CI/CD pipeline hardening", status: "done", priority: "high",
    assigneeId: "u_dev", epic: "Infra", estimateHours: 14, loggedHours: 16,
    createdAt: rel(-25), dueDate: rel(-10), completedAt: rel(-9),
    dependsOn: [], tags: ["devops"],
  },
  {
    id: "LATENT-14", title: "Observability & error tracking", status: "review", priority: "medium",
    assigneeId: "u_dev", epic: "Infra", estimateHours: 12, loggedHours: 11,
    createdAt: rel(-12), dueDate: rel(1), completedAt: null,
    dependsOn: [], tags: ["devops"],
  },
  {
    id: "LATENT-15", title: "Load test query engine", status: "backlog", priority: "high",
    assigneeId: "u_tom", epic: "Infra", estimateHours: 10, loggedHours: 0,
    createdAt: rel(-6), dueDate: rel(7), completedAt: null,
    dependsOn: ["LATENT-9"], tags: ["qa", "performance"],
  },
  {
    id: "LATENT-16", title: "E2E test suite for auth", status: "blocked", priority: "high",
    assigneeId: "u_tom", epic: "Authentication", estimateHours: 12, loggedHours: 2,
    createdAt: rel(-8), dueDate: rel(2), completedAt: null,
    dependsOn: ["LATENT-1", "LATENT-3"], tags: ["qa"],
  },
];

export const docs: Doc[] = [
  {
    id: "doc_auth_spec", title: "Authentication Architecture Spec", kind: "spec", authorId: "u_arjun",
    createdAt: rel(-27), updatedAt: rel(-5),
    summary: "OAuth2 + rotating refresh tokens with RBAC session middleware. Decided to defer SSO to post-launch. Risk: third-party provider rate limits during token rotation.",
    relatedTaskIds: ["LATENT-1", "LATENT-2", "LATENT-4"],
  },
  {
    id: "doc_payments_prd", title: "Payments PRD", kind: "prd", authorId: "u_maya",
    createdAt: rel(-19), updatedAt: rel(-11),
    summary: "Usage-based pricing with three tiers. Stripe as processor. Metering must be eventually-consistent and tamper-evident.",
    relatedTaskIds: ["LATENT-5", "LATENT-6", "LATENT-7"],
  },
  {
    id: "doc_launch_plan", title: "Launch Readiness Plan", kind: "decision", authorId: "u_maya",
    createdAt: rel(-9), updatedAt: rel(-2),
    summary: "Target launch in 3 weeks. Gating items: Authentication, Payments, and load-tested query engine. Auth is the critical path.",
    relatedTaskIds: ["LATENT-1", "LATENT-5", "LATENT-9", "LATENT-15"],
  },
  {
    id: "doc_query_research", title: "Query Engine Benchmark Research", kind: "research", authorId: "u_tom",
    createdAt: rel(-13), updatedAt: rel(-3),
    summary: "Compared columnar vs row-store for event aggregation. Recommend columnar; p95 latency 4x better at 10M events.",
    relatedTaskIds: ["LATENT-9", "LATENT-15"],
  },
  {
    id: "doc_runbook", title: "Incident Runbook", kind: "runbook", authorId: "u_dev",
    createdAt: rel(-11), updatedAt: rel(-4),
    summary: "On-call rotation, rollback procedure, and observability dashboards. Pending: alert thresholds for the query engine.",
    relatedTaskIds: ["LATENT-14"],
  },
];

export const meetings: Meeting[] = [
  {
    id: "mtg_1", title: "Sprint 4 Planning", date: rel(-14), attendeeIds: ["u_maya", "u_arjun", "u_lina", "u_dev", "u_sara", "u_tom"],
    notes: "Committed to auth + dashboard for this sprint. Arjun flagged the query engine is bigger than estimated. Energy high, team aligned on launch date.",
    sentiment: 0.5, decisions: ["Lock launch target at 3 weeks", "Columnar store for query engine"],
  },
  {
    id: "mtg_2", title: "Auth Deep Dive", date: rel(-7), attendeeIds: ["u_maya", "u_arjun", "u_lina", "u_tom"],
    notes: "OAuth provider integration is stuck on token rotation edge cases. Arjun is stretched across auth and query engine. Some frustration about scope creep on RBAC. Tom blocked on E2E until login UI lands.",
    sentiment: -0.35, decisions: ["Defer SSO to post-launch"],
  },
  {
    id: "mtg_3", title: "Design + Frontend Sync", date: rel(-4), attendeeIds: ["u_lina", "u_sara"],
    notes: "Onboarding wizard mocks approved. Lina juggling dashboard charts and login UI review. Good collaboration, fast turnaround on feedback.",
    sentiment: 0.6, decisions: ["Onboarding wizard uses progressive disclosure"],
  },
  {
    id: "mtg_4", title: "Weekly Standup", date: rel(-1), attendeeIds: ["u_maya", "u_arjun", "u_lina", "u_dev", "u_sara", "u_tom"],
    notes: "Auth still blocked, now 4 days past due. Payments progressing. Dev steady. Concern the launch date is at risk if auth slips another week. Tone tired but determined.",
    sentiment: -0.1, decisions: ["Pair Dev with Arjun on token rotation"],
  },
];

export const commits: Commit[] = [
  { id: "a1b2c3d", authorId: "u_arjun", message: "feat(auth): scaffold OAuth2 provider client [LATENT-1]", date: rel(-20), additions: 320, deletions: 12, filesChanged: 8, linkedTaskIds: ["LATENT-1"], type: "feature" },
  { id: "b2c3d4e", authorId: "u_arjun", message: "feat(auth): token rotation service skeleton [LATENT-2]", date: rel(-16), additions: 210, deletions: 4, filesChanged: 5, linkedTaskIds: ["LATENT-2"], type: "feature" },
  { id: "c3d4e5f", authorId: "u_arjun", message: "fix(auth): handle refresh race condition [LATENT-2]", date: rel(-9), additions: 64, deletions: 38, filesChanged: 3, linkedTaskIds: ["LATENT-2"], type: "fix" },
  { id: "d4e5f6a", authorId: "u_arjun", message: "refactor(auth): extract provider rate-limit guard [LATENT-1]", date: rel(-5), additions: 88, deletions: 120, filesChanged: 4, linkedTaskIds: ["LATENT-1"], type: "refactor" },
  { id: "e5f6a7b", authorId: "u_lina", message: "feat(ui): login + signup screens [LATENT-3]", date: rel(-8), additions: 280, deletions: 6, filesChanged: 9, linkedTaskIds: ["LATENT-3"], type: "feature" },
  { id: "f6a7b8c", authorId: "u_lina", message: "feat(dashboard): realtime metrics charts [LATENT-8]", date: rel(-3), additions: 340, deletions: 20, filesChanged: 7, linkedTaskIds: ["LATENT-8"], type: "feature" },
  { id: "a7b8c9d", authorId: "u_lina", message: "feat(dashboard): widget grid + layout [LATENT-10]", date: rel(-7), additions: 190, deletions: 8, filesChanged: 6, linkedTaskIds: ["LATENT-10"], type: "feature" },
  { id: "b8c9d0e", authorId: "u_dev", message: "feat(payments): stripe customer + subscription [LATENT-5]", date: rel(-6), additions: 230, deletions: 10, filesChanged: 6, linkedTaskIds: ["LATENT-5"], type: "feature" },
  { id: "c9d0e1f", authorId: "u_dev", message: "chore(ci): cache deps + parallel jobs [LATENT-13]", date: rel(-10), additions: 60, deletions: 30, filesChanged: 2, linkedTaskIds: ["LATENT-13"], type: "chore" },
  { id: "d0e1f2a", authorId: "u_dev", message: "feat(infra): error tracking + tracing [LATENT-14]", date: rel(-4), additions: 150, deletions: 12, filesChanged: 5, linkedTaskIds: ["LATENT-14"], type: "feature" },
  { id: "e1f2a3b", authorId: "u_dev", message: "feat(dashboard): event aggregation query [LATENT-9]", date: rel(-2), additions: 270, deletions: 16, filesChanged: 4, linkedTaskIds: ["LATENT-9"], type: "feature" },
  { id: "f2a3b4c", authorId: "u_tom", message: "test(infra): query engine load harness [LATENT-15]", date: rel(-3), additions: 120, deletions: 0, filesChanged: 3, linkedTaskIds: ["LATENT-15"], type: "test" },
  { id: "a3b4c5d", authorId: "u_tom", message: "docs(research): query benchmark writeup", date: rel(-13), additions: 0, deletions: 0, filesChanged: 1, linkedTaskIds: ["LATENT-9"], type: "docs" },
  { id: "b4c5d6e", authorId: "u_sara", message: "feat(onboarding): empty states [LATENT-12]", date: rel(-6), additions: 95, deletions: 4, filesChanged: 4, linkedTaskIds: ["LATENT-12"], type: "feature" },
];

export const reviews: Review[] = [
  { id: "rev_1", reviewerId: "u_tom", commitId: "e5f6a7b", date: rel(-7), comments: 6, approved: true },
  { id: "rev_2", reviewerId: "u_arjun", commitId: "f6a7b8c", date: rel(-2), comments: 4, approved: true },
  { id: "rev_3", reviewerId: "u_dev", commitId: "c3d4e5f", date: rel(-8), comments: 9, approved: false },
  { id: "rev_4", reviewerId: "u_tom", commitId: "b8c9d0e", date: rel(-5), comments: 5, approved: true },
  { id: "rev_5", reviewerId: "u_lina", commitId: "d0e1f2a", date: rel(-3), comments: 2, approved: true },
  { id: "rev_6", reviewerId: "u_tom", commitId: "e1f2a3b", date: rel(-1), comments: 7, approved: false },
  { id: "rev_7", reviewerId: "u_arjun", commitId: "a7b8c9d", date: rel(-6), comments: 3, approved: true },
];

export const sprints: Sprint[] = [
  {
    id: "sprint_3", name: "Sprint 3 — Foundations", startDate: rel(-28), endDate: rel(-15),
    goal: "Infra, dashboard shell, design system", taskIds: ["LATENT-10", "LATENT-12", "LATENT-13"],
  },
  {
    id: "sprint_4", name: "Sprint 4 — Auth & Data", startDate: rel(-14), endDate: rel(0),
    goal: "Ship authentication and the analytics query engine", taskIds: ["LATENT-1", "LATENT-2", "LATENT-3", "LATENT-8", "LATENT-9", "LATENT-14", "LATENT-16"],
  },
  {
    id: "sprint_5", name: "Sprint 5 — Monetize & Launch", startDate: rel(0), endDate: rel(14),
    goal: "Payments, onboarding, load testing, launch", taskIds: ["LATENT-4", "LATENT-5", "LATENT-6", "LATENT-11", "LATENT-15"],
  },
];

/** Committed launch date (investor demo). Used by the Digital Twin baseline. */
export const PLANNED_LAUNCH = rel(20);

export const seedKnowledge: Knowledge = {
  team,
  tasks,
  docs,
  meetings,
  commits,
  reviews,
  sprints,
};
