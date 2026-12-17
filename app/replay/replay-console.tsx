"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ModeBar } from "@/components/replay-controls/mode-bar";
import { ReplayControls } from "@/components/replay-controls/replay-controls";
import type { Speed } from "@/components/replay-controls/speed-picker";
import { CONTENT } from "@/components/section";
import { Console } from "@/components/console/console";
import type { LiveAnswer } from "@/app/live-console";
import { pacificDate } from "@/lib/caiso/time";
import { todayChoice, type ReplayDayInfo } from "@/lib/grid/replay";
import { lastReading, openingMoment, viewAt, wholeDay, type StoredDay } from "@/lib/grid/view-at";

const TICK = 250;
const STEP = 5 * 60_000;

/** Today's Pacific date, read in the browser: the replay pages are built ahead of time. */
const noSubscribe = () => () => {};
const useToday = () => useSyncExternalStore(noSubscribe, () => pacificDate(new Date()), () => null);

/** Today so far, from the same live data the Live tab uses. Alerts that ended earlier today aren't in it. */
async function fetchToday(signal: AbortSignal): Promise<StoredDay> {
  const res = await fetch("/api/grid", { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { day, alerts }: LiveAnswer = await res.json();
  if (!day?.intervals.some((i) => i.demand !== null)) throw new Error("No readings yet today");
  return { day, alerts: alerts?.current ?? [] };
}

/**
 * Replay: pick a day, play it, change speed, drag the time. The clock runs in the browser.
 * Besides the stored days it offers today so far, which stops at the latest reading.
 * `barOnly` shows just the mode bar. With `dayPath`, each day has an address (`{dayPath}/{date}`,
 * or `{dayPath}/today`), kept in step as days are picked.
 */
export function ReplayConsole({
  days,
  stored: first,
  now: firstNow,
  hrefs,
  dayPath,
  today: todayFromServer,
  barOnly = false,
}: {
  days: ReplayDayInfo[];
  /** Set when the page opens on today so far, so the picker can name it before the browser takes over. */
  today?: string;
  stored: StoredDay;
  now: string;
  hrefs: { live: string; replay: string };
  dayPath?: string;
  barOnly?: boolean;
}) {
  const [stored, setStored] = useState(first);
  const [date, setDate] = useState(first.day.date);
  const [now, setNow] = useState(() => Date.parse(firstNow));
  const [wantsPlay, setWantsPlay] = useState(false);
  const [speed, setSpeed] = useState<Speed>(300);
  const [held, setHeld] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const request = useRef<AbortController>(null);

  const today = useToday() ?? todayFromServer ?? null;
  const choices = useMemo(() => (today ? [todayChoice(today), ...days] : days), [today, days]);

  const end = lastReading(stored);
  const playing = wantsPlay && now < end;
  useEffect(() => {
    // While the slider is held, the clock waits for it.
    if (!playing || held) return;
    const timer = setInterval(() => setNow((t) => Math.min(end, t + TICK * speed)), TICK);
    return () => clearInterval(timer);
  }, [playing, held, speed, end]);

  // Readings come every 5 minutes, so the page only changes that often. It also follows the clock at lower
  // priority: the slider keeps up with a finger, and a slow phone skips the steps it has no time to draw.
  const step = Math.floor(now / STEP) * STEP;
  const latest = useMemo(() => ({ stored, step }), [stored, step]);
  const shown = useDeferredValue(latest);
  const view = useMemo(() => viewAt(shown.stored, new Date(shown.step).toISOString(), "replay"), [shown]);
  const clock = new Date(now).toISOString();
  const runs = useMemo(() => ({ runs: playing && !held, pace: STEP / 1000 / speed }), [playing, held, speed]);

  const current = stored.day.date;
  const pick = useCallback(async (next: string) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setDate(next);
    setWantsPlay(false);
    setLoading(true);
    setError(undefined);
    try {
      let loaded: StoredDay;
      if (next === today) {
        loaded = await fetchToday(controller.signal);
      } else {
        const res = await fetch(`/api/replay/${next}`, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const { day, alerts }: StoredDay = await res.json();
        loaded = { day, alerts };
      }
      if (controller.signal.aborted) return;
      setStored(loaded);
      setNow(openingMoment(loaded));
      if (dayPath) window.history.replaceState(null, "", `${dayPath}/${next === today ? "today" : next}`);
    } catch {
      if (controller.signal.aborted) return;
      setDate(current);
      setError("That day didn't load. Try again.");
    } finally {
      if (request.current === controller) setLoading(false);
    }
  }, [current, dayPath, today]);

  const controls = (
    <ReplayControls
      start={stored.day.intervals[0].t}
      now={clock}
      days={choices}
      date={date}
      stretches={wholeDay(stored).stretches}
      playing={playing}
      speed={speed}
      loading={loading}
      error={error}
      onDate={pick}
      onPlaying={(play) => {
        if (play && now >= end) setNow(Date.parse(stored.day.intervals[0].t));
        setWantsPlay(play);
      }}
      onSpeed={setSpeed}
      onSeek={(t, done) => {
        // Today so far stops at the latest reading.
        setNow(Math.min(end, Date.parse(t)));
        setHeld(!done);
      }}
    />
  );
  if (!barOnly) return <Console hrefs={hrefs} view={view} now={clock} time={runs} controls={controls} />;
  return (
    <ModeBar view={view} now={clock} hrefs={hrefs}>
      <div className={`${CONTENT} border-t border-line py-2`}>{controls}</div>
    </ModeBar>
  );
}
