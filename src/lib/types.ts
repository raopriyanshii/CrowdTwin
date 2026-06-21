// ─────────────────────────────────────────────────────────────
// LATENT OS X — Core domain model
// The knowledge graph is built from these entities. Every engine
// (Digital Twin, Founder Copilot, Time Machine, etc.) reasons over
// the same normalized graph regardless of whether the source is
// Notion, GitHub, or seed data.
// ─────────────────────────────────────────────────────────────

export type ISODate = string;

export type TaskStatus = "backlog" | "todo" | "in_progress" | "review" | "done" | "blocked";
export type Priority = "low" | "medium" | "high" | "critical";

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  avatar: string; // initials
  /** Hex accent used in charts and the knowledge graph. */
  color: string;
  capacityHoursPerWeek: number;
}

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  priority: Priority;
  assigneeId: string | null;
  /** Workstream / epic the task belongs to. */
  epic: string;
  estimateHours: number;
  /** Hours actually logged so far. */
  loggedHours: number;
  createdAt: ISODate;
  /** Planned completion date. */
  dueDate: ISODate | null;
  completedAt: ISODate | null;
  /** Ids of tasks that must finish before this one can. */
  dependsOn: string[];
  tags: string[];
}

export interface Doc {
  id: string;
  title: string;
  kind: "prd" | "spec" | "decision" | "research" | "runbook" | "note";
  authorId: string;
  createdAt: ISODate;
  updatedAt: ISODate;
  summary: string;
  /** Tasks/epics this document is about. */
  relatedTaskIds: string[];
}

export interface Meeting {
  id: string;
  title: string;
  date: ISODate;
  attendeeIds: string[];
  notes: string;
  /** -1 (tense) … 0 (neutral) … 1 (energized). Derived by mood engine if absent. */
  sentiment?: number;
  decisions: string[];
}

export interface Commit {
  id: string; // sha (short)
  authorId: string;
  message: string;
  date: ISODate;
  additions: number;
  deletions: number;
  filesChanged: number;
  /** Task ids referenced in the commit message, e.g. LATENT-12. */
  linkedTaskIds: string[];
  /** Heuristic classification used by GitHub Memory. */
  type: "feature" | "fix" | "refactor" | "docs" | "test" | "chore";
}

export interface Review {
  id: string;
  reviewerId: string;
  commitId: string;
  date: ISODate;
  comments: number;
  approved: boolean;
}

export interface Sprint {
  id: string;
  name: string;
  startDate: ISODate;
  endDate: ISODate;
  goal: string;
  taskIds: string[];
}

export interface Knowledge {
  team: TeamMember[];
  tasks: Task[];
  docs: Doc[];
  meetings: Meeting[];
  commits: Commit[];
  reviews: Review[];
  sprints: Sprint[];
}

// ─── Engine output contracts ─────────────────────────────────

export interface RiskFlag {
  id: string;
  severity: "low" | "medium" | "high" | "critical";
  title: string;
  detail: string;
  /** 0..1 model confidence. */
  confidence: number;
  relatedTaskIds: string[];
  category: "deadline" | "dependency" | "burnout" | "quality" | "scope" | "collaboration";
}

export interface TwinScenario {
  id: string;
  label: string;
  /** 0..1 launch probability under this scenario. */
  launchProbability: number;
  predictedSlipDays: number;
  narrative: string;
}

export interface TwinPrediction {
  baselineLaunchProbability: number;
  predictedLaunchDate: ISODate;
  plannedLaunchDate: ISODate;
  predictedSlipDays: number;
  confidence: number;
  scenarios: TwinScenario[];
  atRiskTasks: { taskId: string; title: string; failureProbability: number; reason: string }[];
  burnoutForecast: { memberId: string; name: string; probability: number; drivers: string[] }[];
}

export interface MemberHealth {
  memberId: string;
  name: string;
  role: string;
  color: string;
  /** 0..100 composite wellbeing score. */
  healthScore: number;
  burnoutRisk: number; // 0..1
  loadRatio: number; // assigned/capacity
  collaborationIndex: number; // 0..1
  sentiment: number; // -1..1
  signals: string[];
  silent: boolean;
}

export interface ContributionScore {
  memberId: string;
  name: string;
  color: string;
  total: number;
  breakdown: {
    code: number;
    reviews: number;
    docs: number;
    research: number;
    testing: number;
  };
  /** Share of impact that is "invisible" (non-code). */
  invisibleShare: number;
}

export interface CopilotReport {
  date: ISODate;
  sprintHealthScore: number;
  summary: string;
  blockers: { taskId: string; title: string; detail: string }[];
  risks: RiskFlag[];
  delayedTasks: { taskId: string; title: string; daysLate: number }[];
  workload: { memberId: string; name: string; loadRatio: number }[];
  recommendations: string[];
}

export interface TimelineSnapshot {
  asOf: ISODate;
  taskStatuses: Record<TaskStatus, number>;
  knownTasks: number;
  shippedCommits: number;
  openDocs: number;
  decisions: string[];
  narrative: string;
}

export interface DnaProfile {
  /** Headline personality archetype, e.g. "Velocity-driven builders". */
  archetype: string;
  velocityTrend: number; // tasks/sprint slope
  estimationBias: { area: string; biasPercent: number }[];
  cadence: string;
  strengths: string[];
  blindSpots: string[];
  predictions: string[];
}

export interface GraphNode {
  id: string;
  label: string;
  type: "member" | "task" | "doc" | "commit" | "meeting" | "epic";
  weight: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  kind: string;
  weight: number;
}

export interface KnowledgeGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}
