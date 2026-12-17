import { connection } from "next/server";
import { Suspense } from "react";
import { Console } from "@/components/console/console";
import { getLiveGrid } from "@/lib/grid/live";
import { MODE_HREFS } from "./links";
import { LiveConsole, type LiveAnswer } from "./live-console";

/** Live: today's grid. The first view is drawn on the server, so Loading is rare. */
export default function LivePage() {
  return (
    <Suspense fallback={<Console hrefs={MODE_HREFS} view={null} />}>
      <FirstView />
    </Suspense>
  );
}

async function FirstView() {
  await connection(); // per request: status depends on the current time
  const now = new Date();
  let initial: LiveAnswer | null = null;
  try {
    const { day, alerts, fetchedAt } = await getLiveGrid(now);
    initial = { day, alerts, fetchedAt };
  } catch (err) {
    // The page still loads: the browser asks again and shows delayed if that fails too.
    console.error("live page: first view failed", err);
  }
  return <LiveConsole initial={initial} serverNow={now.toISOString()} />;
}
