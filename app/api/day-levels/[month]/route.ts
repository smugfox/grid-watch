import { connection } from "next/server";
import { pacificDate } from "@/lib/caiso/time";
import { monthLevels } from "@/lib/grid/day-levels";

const YEAR = 365 * 24 * 60 * 60;

/**
 * The worst level of each day in a month that data/day-index.json doesn't cover yet, so the
 * replay calendar marks new days. Only tight and emergency days are listed.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/day-levels/[month]">) {
  await connection(); // which days are past depends on today
  const { month } = await params;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return Response.json({ error: "Ask for a month as YYYY-MM." }, { status: 404 });
  }
  const today = pacificDate(new Date());
  const result = await monthLevels(month, today);
  // A finished month never changes. The current one gains a day each night.
  const maxAge = !result.complete ? 0 : month < today.slice(0, 7) ? YEAR : 60 * 60;
  return Response.json(result, {
    headers: { "Cache-Control": maxAge ? `public, s-maxage=${maxAge}` : "no-store" },
  });
}
