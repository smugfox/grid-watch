import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { MODE_HREFS } from "@/app/links";
import { Console } from "@/components/console/console";
import { pacificDate } from "@/lib/caiso/time";
import { isHistoryDate, REPLAY_DAYS } from "@/lib/grid/replay";
import { getAnyDay, getReplayDay, type ReplayDayResponse } from "@/lib/grid/replay-store";
import { openingMoment } from "@/lib/grid/view-at";
import { ReplayConsole } from "../replay-console";

export const generateStaticParams = () => REPLAY_DAYS.map((d) => ({ day: d.date }));

/** Plain, because picking another day in the page doesn't reload it. */
export const metadata: Metadata = { title: "Replay, Grid Watch" };

/**
 * Replay of a past day. The stored days are prerendered; any other day back to April 2018 is
 * fetched from CAISO's history the first time someone opens it. The clock runs in the browser.
 */
export default function ReplayPage({ params }: PageProps<"/replay/[day]">) {
  return (
    <Suspense fallback={<Console hrefs={MODE_HREFS} view={null} />}>
      <ReplayDay params={params} />
    </Suspense>
  );
}

async function ReplayDay({ params }: Pick<PageProps<"/replay/[day]">, "params">) {
  const { day: date } = await params;
  const full = (await getReplayDay(date)) ?? (await fromHistory(date));
  if (!full) notFound();
  const stored = { day: full.day, alerts: full.alerts, alertsKnown: full.alertsKnown };
  return (
    <ReplayConsole
      hrefs={MODE_HREFS}
      dayPath="/replay"
      days={REPLAY_DAYS}
      stored={stored}
      now={new Date(openingMoment(stored)).toISOString()}
    />
  );
}

async function fromHistory(date: string): Promise<ReplayDayResponse | null> {
  await connection(); // which days count as past depends on today
  if (!isHistoryDate(date, pacificDate(new Date()))) return null;
  return getAnyDay(date);
}
