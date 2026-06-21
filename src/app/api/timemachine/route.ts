import { NextResponse } from "next/server";
import { getKnowledge } from "@/lib/data/source";
import { eventStream, playback, snapshotAt } from "@/lib/engines/timemachine";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const k = await getKnowledge();
  const url = new URL(req.url);
  const asOf = url.searchParams.get("asOf");

  return NextResponse.json({
    snapshot: asOf ? snapshotAt(k, asOf) : null,
    playback: playback(k, 8),
    events: eventStream(k),
  });
}
