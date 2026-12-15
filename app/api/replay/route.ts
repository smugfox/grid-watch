import { REPLAY_DAYS } from "@/lib/grid/replay";

/** Days available for replay. Contract: docs/api.md. */
export async function GET() {
  return Response.json({ days: REPLAY_DAYS });
}
