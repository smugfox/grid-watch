import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DEFAULT_REPLAY_DAY, MODE_HREFS } from "@/app/links";
import { Console } from "@/components/console/console";
import { getLiveGrid } from "@/lib/grid/live";
import { REPLAY_DAYS } from "@/lib/grid/replay";
import { openingMoment } from "@/lib/grid/view-at";
import { ReplayConsole } from "../replay-console";

export const metadata: Metadata = { title: "Replay, Grid Watch" };

/** Replay of today so far, from the same live data as `/`. Opens where any replay day does, but never after the latest reading. */
export default function ReplayToday() {
  return (
    <Suspense fallback={<Console hrefs={MODE_HREFS} view={null} />}>
      <Today />
    </Suspense>
  );
}

async function Today() {
  await connection(); // today changes: never prerendered
  const live = await getLiveGrid(new Date()).catch(() => null);
  const stored = live && { day: live.day, alerts: live.alerts?.current ?? [] };
  // No readings yet (just after midnight, or CAISO is down): open the default day instead.
  if (!stored?.day.intervals.some((i) => i.demand !== null)) redirect(`/replay/${DEFAULT_REPLAY_DAY}`);
  return (
    <ReplayConsole
      hrefs={MODE_HREFS}
      dayPath="/replay"
      today={stored.day.date}
      days={REPLAY_DAYS}
      stored={stored}
      now={new Date(openingMoment(stored)).toISOString()}
    />
  );
}
