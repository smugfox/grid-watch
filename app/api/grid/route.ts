import { connection } from "next/server";
import { getLiveGrid } from "@/lib/grid/live";

/**
 * Today's grid: normalized intervals, alerts and status. Contract: docs/api.md.
 * Never returns 500 for bad CAISO data: problems are listed and state is "delayed".
 */
export async function GET() {
  await connection(); // per request: status depends on the current time
  try {
    const grid = await getLiveGrid(new Date());
    return Response.json(grid, {
      headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=30" },
    });
  } catch (err) {
    // Only reached if something outside the CAISO parsing path breaks.
    console.error("api/grid failed", err);
    return Response.json(
      { state: "delayed", status: null, problems: [{ source: "server", message: "Live data is unavailable." }] },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
