import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MODE_HREFS } from "@/app/links";
import { REPLAY_DAYS } from "@/lib/grid/replay";
import { getReplayDay } from "@/lib/grid/replay-store";
import { openingMoment } from "@/lib/grid/view-at";
import { ReplayConsole } from "../replay-console";

export const generateStaticParams = () => REPLAY_DAYS.map((d) => ({ day: d.date }));

/** Plain, because picking another day in the page doesn't reload it. */
export const metadata: Metadata = { title: "Replay, Grid Watch" };

/** Replay of a stored day. Prerendered for every day; the clock runs in the browser. */
export default async function ReplayPage({ params }: PageProps<"/replay/[day]">) {
  const { day } = await params;
  const full = await getReplayDay(day);
  if (!full) notFound();
  const stored = { day: full.day, alerts: full.alerts };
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
