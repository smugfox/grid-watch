import { connection } from "next/server";
import { pacificDate } from "@/lib/caiso/time";
import { isHistoryDate } from "@/lib/grid/replay";
import { getAnyDay } from "@/lib/grid/replay-store";

const YEAR = 365 * 24 * 60 * 60;

/**
 * Any past day back to April 10, 2018, in the same shape as /api/replay/{day}. Stored days
 * come from the repo; others are fetched from CAISO's history once and kept in the shared cache.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/history/[day]">) {
  await connection(); // which days count as past depends on today
  const { day } = await params;
  if (!isHistoryDate(day, pacificDate(new Date()))) {
    return Response.json({ error: "Pick a day from April 10, 2018 to yesterday." }, { status: 404 });
  }
  try {
    const replay = await getAnyDay(day);
    if (!replay) return Response.json({ error: "CAISO has no readings for that day." }, { status: 404 });
    // A past day never changes.
    return Response.json(replay, { headers: { "Cache-Control": `public, s-maxage=${YEAR}, immutable` } });
  } catch (err) {
    console.error(`api/history/${day} failed`, err);
    return Response.json(
      { error: "CAISO didn't answer. Try again." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
