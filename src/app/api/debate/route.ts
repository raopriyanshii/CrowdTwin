import { NextResponse } from "next/server";
import { runDebate } from "@/lib/ai/features";

export const dynamic = "force-dynamic";
export const maxDuration = 45;

export async function POST(req: Request) {
  const { topic } = (await req.json().catch(() => ({}))) as { topic?: string };
  if (!topic?.trim()) {
    return NextResponse.json({ error: "Missing topic" }, { status: 400 });
  }
  return NextResponse.json(await runDebate(topic.trim()));
}
