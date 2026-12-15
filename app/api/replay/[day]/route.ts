import { REPLAY_DAYS } from "@/lib/grid/replay";
import { getReplayDay } from "@/lib/grid/replay-store";

/** One stored day plus its curated alerts. Prerendered for every replay day. */
export async function generateStaticParams() {
  return REPLAY_DAYS.map((d) => ({ day: d.date }));
}

export async function GET(_request: Request, { params }: RouteContext<"/api/replay/[day]">) {
  const { day } = await params;
  const replay = await getReplayDay(day);
  if (!replay) {
    return Response.json({ error: `No replay data for ${day}.` }, { status: 404 });
  }
  return Response.json(replay);
}
