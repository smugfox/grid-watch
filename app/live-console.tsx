"use client";

import { useEffect, useState } from "react";
import { Console } from "@/components/console/console";
import type { Time } from "@/components/motion";
import type { View } from "@/components/view";
import { pacificDate } from "@/lib/caiso/time";
import { dayLevels } from "@/lib/grid/moments";
import { liveAlerts, liveView, type LiveData } from "@/lib/grid/view-at";
import type { StatusLevel } from "@/lib/status";
import { MODE_HREFS } from "./links";

/** The live answer, as `/api/grid` gives it. */
export type LiveAnswer = LiveData & { fetchedAt: string };

/** Time runs in live: the rising color, counting numbers and gliding charts are on. */
const LIVE: Time = { runs: true };
/** How often to ask for new data. The server asks CAISO at most every 5 minutes. */
const POLL_MS = 60_000;
/** How often the clock moves, and status is checked against it. */
const TICK_MS = 15_000;

/**
 * The live page. The server draws the first view; after that this asks `/api/grid`
 * every minute. A failed request keeps the last data, and status, worked out again
 * against the clock, turns delayed once it's over 15 minutes old. Never blank.
 */
export function LiveConsole({ initial, serverNow }: { initial: LiveAnswer | null; serverNow: string }) {
  const [view, setView] = useState<View | null>(() => initial && liveView(initial, serverNow));
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    let data = initial;
    let levels = data && dayLevels(data.day, liveAlerts(data));
    let lastPoll = initial ? Date.now() : 0;
    let stopped = false;

    const redraw = () => {
      const clock = new Date().toISOString();
      setNow(clock);
      if (!data || !levels) return;
      const next = liveView(data, clock, levels);
      // A new view redraws the sections. Only make one when something shown has changed.
      setView((prev) => (prev && sameView(prev, next) ? prev : next));
    };

    const poll = async () => {
      lastPoll = Date.now();
      try {
        const res = await fetch("/api/grid");
        const body = (await res.json()) as Partial<LiveAnswer>;
        if (res.ok && body.day && body.fetchedAt && body.fetchedAt !== data?.fetchedAt) {
          data = { day: body.day, alerts: body.alerts ?? null, fetchedAt: body.fetchedAt };
          levels = dayLevels(data.day, liveAlerts(data));
        }
      } catch {
        // Keep the last data. Status turns delayed by itself as it ages.
      }
      if (!data) {
        // Nothing has ever loaded: an empty day reads as delayed, with no data yet.
        data = { day: emptyDay(), alerts: null, fetchedAt: "" };
        levels = dayLevels(data.day, []);
      }
      if (!stopped) redraw();
    };

    if (!initial) void poll();
    const timer = setInterval(() => {
      if (Date.now() - lastPoll >= POLL_MS) void poll();
      else redraw();
    }, TICK_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [initial]);

  useLevelInTab(view?.status.level ?? null);

  return <Console hrefs={MODE_HREFS} view={view} now={now} time={LIVE} />;
}

function sameView(a: View, b: View): boolean {
  return (
    a.day === b.day &&
    a.status.level === b.status.level &&
    a.status.reason === b.status.reason &&
    a.status.asOf === b.status.asOf &&
    a.alerts.length === b.alerts.length &&
    a.alerts.every((x, i) => x.id === b.alerts[i].id) &&
    a.moments.length === b.moments.length &&
    a.alertsMissing === b.alertsMissing
  );
}

function emptyDay(): LiveData["day"] {
  return { date: pacificDate(new Date()), intervals: [], source: "outlook", dstGap: false, missingReports: [] };
}

const TAB: Partial<Record<StatusLevel, { title: string; icon: string }>> = {
  tight: { title: "Tight, Grid Watch", icon: "/icon-tight.svg" },
  emergency: { title: "Emergency, Grid Watch", icon: "/icon-emergency.svg" },
};

/**
 * Tight and emergency show in the tab, so they're noticed with the page in the background:
 * the icon takes the level's color, and the title names it, so color is never the only sign.
 */
function useLevelInTab(level: StatusLevel | null) {
  useEffect(() => {
    const tab = level && TAB[level];
    if (!tab) return;
    const title = document.title;
    document.title = tab.title;
    const link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/svg+xml";
    link.href = tab.icon;
    // Last in the head wins over the icons Next adds.
    document.head.append(link);
    return () => {
      document.title = title;
      link.remove();
    };
  }, [level]);
}
