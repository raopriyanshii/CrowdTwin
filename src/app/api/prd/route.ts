import { NextResponse } from "next/server";
import { generatePrd } from "@/lib/ai/features";
import { createNotionTasks } from "@/lib/integrations/notion";

export const dynamic = "force-dynamic";
export const maxDuration = 45;

export async function POST(req: Request) {
  const { idea, push } = (await req.json().catch(() => ({}))) as { idea?: string; push?: boolean };
  if (!idea?.trim()) {
    return NextResponse.json({ error: "Missing idea" }, { status: 400 });
  }
  const prd = await generatePrd(idea.trim());

  // Optionally persist generated tasks into Notion (no-op without creds).
  let notion = { created: 0, persisted: false };
  if (push) {
    notion = await createNotionTasks(
      prd.tasks.map((t) => ({ title: t.title, priority: t.priority, epic: prd.title }))
    );
  }

  return NextResponse.json({ prd, notion });
}
