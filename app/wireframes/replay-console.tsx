"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ModeBar } from "@/components/replay-controls/mode-bar";
import { ReplayControls } from "@/components/replay-controls/replay-controls";
import type { Speed } from "@/components/replay-controls/speed-picker";
import { CONTENT } from "@/components/section";
import type { ReplayDayInfo } from "@/lib/grid/replay";
import { Console } from "./console";
import { MODE_HREFS } from "./links";
import { viewAt, wholeDay, type StoredDay } from "./view-at";

const HOUR = 60 * 60_000;
const TICK = 250;

/** The last 5-minute reading of the day. */
const lastMoment = (s: StoredDay) => Date.parse(s.day.intervals[0].t) + 24 * HOUR - 5 * 60_000;

/** An hour before the first Flex Alert or emergency, or noon on a day without one. */
function openingMoment({ day, alerts }: StoredDay): number {
  const midnight = Date.parse(day.intervals[0].t);
  const starts = alerts.filter((a) => /^(flex|eea_[123])$/.test(a.level)).map((a) => Date.parse(a.start));
  return starts.length > 0 ? Math.max(midnight, Math.min(...starts) - HOUR) : midnight + 12 * HOUR;
}

/** Replay that works: pick a day, play it, change speed, drag the time. `barOnly` shows just the mode bar. */
export function ReplayConsole({
  days,
  stored: first,
  now: firstNow,
  barOnly = false,
}: {
  days: ReplayDayInfo[];
  stored: StoredDay;
  now: string;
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

  const end = lastMoment(stored);
  const playing = wantsPlay && now < end;
  useEffect(() => {
    // While the slider is held, the clock waits for it.
    if (!playing || held) return;
    const timer = setInterval(() => setNow((t) => Math.min(end, t + TICK * speed)), TICK);
    return () => clearInterval(timer);
  }, [playing, held, speed, end]);

  const view = useMemo(() => viewAt(stored, new Date(now).toISOString(), "replay"), [stored, now]);

  async function pick(next: string) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setDate(next);
    setWantsPlay(false);
    setLoading(true);
    setError(undefined);
    try {
      const res = await fetch(`/api/replay/${next}`, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { day, alerts }: StoredDay = await res.json();
      if (controller.signal.aborted) return;
      setStored({ day, alerts });
      setNow(openingMoment({ day, alerts }));
    } catch {
      if (controller.signal.aborted) return;
      setDate(stored.day.date);
      setError("That day didn't load. Try again.");
    } finally {
      if (request.current === controller) setLoading(false);
    }
  }

  const controls = (
    <ReplayControls
      view={view}
      days={days}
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
        setNow(Date.parse(t));
        setHeld(!done);
      }}
    />
  );
  if (!barOnly) return <Console view={view} controls={controls} />;
  return (
    <ModeBar view={view} hrefs={MODE_HREFS}>
      <div className={`${CONTENT} border-t border-line py-2`}>{controls}</div>
    </ModeBar>
  );
}
