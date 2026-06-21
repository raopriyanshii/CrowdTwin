import { NextResponse } from "next/server";
import { getKnowledge } from "@/lib/data/source";
import { askBrain } from "@/lib/ai/features";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: Request) {
  const { question } = (await req.json().catch(() => ({}))) as { question?: string };
  if (!question?.trim()) {
    return NextResponse.json({ error: "Missing question" }, { status: 400 });
  }
  const k = await getKnowledge();
  return NextResponse.json(await askBrain(k, question.trim()));
}
