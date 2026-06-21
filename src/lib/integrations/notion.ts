import type { Task, TaskStatus } from "@/lib/types";

// ─────────────────────────────────────────────────────────────
// Notion adapter — the operating substrate of LATENT OS X.
// Reads a Tasks database and normalizes pages into graph tasks.
// Also exposes a writer used by the PRD/Voice features to push
// generated work items back into Notion. No-ops without creds.
// ─────────────────────────────────────────────────────────────

const NOTION_VERSION = "2022-06-28";

function mapStatus(name?: string): TaskStatus {
  switch ((name ?? "").toLowerCase()) {
    case "done":
    case "complete":
      return "done";
    case "in progress":
    case "doing":
      return "in_progress";
    case "in review":
    case "review":
      return "review";
    case "blocked":
      return "blocked";
    case "todo":
    case "to do":
      return "todo";
    default:
      return "backlog";
  }
}

export async function fetchNotionTasks(): Promise<Task[]> {
  const key = process.env.NOTION_API_KEY;
  const db = process.env.NOTION_TASKS_DB_ID;
  if (!key || !db) return [];

  try {
    const res = await fetch(`https://api.notion.com/v1/databases/${db}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ page_size: 100 }),
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = (await res.json()) as any;

    return (data.results ?? []).map((page: any): Task => {
      const props = page.properties ?? {};
      const title =
        props.Name?.title?.[0]?.plain_text ??
        props.Title?.title?.[0]?.plain_text ??
        "Untitled";
      return {
        id: page.id,
        title,
        status: mapStatus(props.Status?.status?.name ?? props.Status?.select?.name),
        priority: (props.Priority?.select?.name?.toLowerCase() as Task["priority"]) ?? "medium",
        assigneeId: props.Assignee?.people?.[0]?.id ?? null,
        epic: props.Epic?.select?.name ?? "General",
        estimateHours: props.Estimate?.number ?? 8,
        loggedHours: props.Logged?.number ?? 0,
        createdAt: page.created_time,
        dueDate: props.Due?.date?.start ?? null,
        completedAt: props.Status?.status?.name === "Done" ? page.last_edited_time : null,
        dependsOn: [],
        tags: (props.Tags?.multi_select ?? []).map((t: any) => t.name),
      };
    });
  } catch {
    return [];
  }
}

export interface NotionTaskDraft {
  title: string;
  priority?: string;
  due?: string | null;
  epic?: string;
}

/** Push generated tasks (from PRD / Voice CEO) into Notion. */
export async function createNotionTasks(
  drafts: NotionTaskDraft[]
): Promise<{ created: number; persisted: boolean }> {
  const key = process.env.NOTION_API_KEY;
  const db = process.env.NOTION_TASKS_DB_ID;
  if (!key || !db) return { created: drafts.length, persisted: false };

  let created = 0;
  for (const d of drafts) {
    try {
      const res = await fetch("https://api.notion.com/v1/pages", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Notion-Version": NOTION_VERSION,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          parent: { database_id: db },
          properties: {
            Name: { title: [{ text: { content: d.title } }] },
            ...(d.priority ? { Priority: { select: { name: d.priority } } } : {}),
            ...(d.epic ? { Epic: { select: { name: d.epic } } } : {}),
            ...(d.due ? { Due: { date: { start: d.due } } } : {}),
          },
        }),
      });
      if (res.ok) created++;
    } catch {
      /* best-effort */
    }
  }
  return { created, persisted: true };
}
