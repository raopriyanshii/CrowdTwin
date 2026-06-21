import { NextResponse } from "next/server";
import { getKnowledge } from "@/lib/data/source";
import { predictTwin } from "@/lib/engines/twin";

export const dynamic = "force-dynamic";

export async function GET() {
  const k = await getKnowledge();
  return NextResponse.json(predictTwin(k));
}
