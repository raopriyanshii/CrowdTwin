import { NextResponse } from "next/server";
import { parseVoiceCommand } from "@/lib/ai/features";
import { createNotionTasks } from "@/lib/integrations/notion";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: Request) {
  const { utterance, push } = (await req.json().catch(() => ({}))) as {
    utterance?: string;
    push?: boolean;
  };
  if (!utterance?.trim()) {
    return NextResponse.json({ error: "Missing utterance" }, { status: 400 });
  }
  const command = await parseVoiceCommand(utterance.trim());

  let notion = { created: 0, persisted: false };
  if (push && command.task) {
    notion = await createNotionTasks([
      { title: command.task.title, priority: command.task.priority, due: command.task.due, epic: command.task.epic },
    ]);
  }

  return NextResponse.json({ command, notion });
}
