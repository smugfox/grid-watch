"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { type Time, TimeContext } from "@/components/motion";
import { DayCalendar } from "@/components/replay-controls/day-calendar";
import { ReplayControls } from "@/components/replay-controls/replay-controls";
import { SpeedPicker, type Speed } from "@/components/replay-controls/speed-picker";
import { Timeline } from "@/components/replay-controls/timeline";
import { RisingField } from "@/components/status-header/rising-field";
import { StatusHeader } from "@/components/status-header/status-header";
import { pacificDate } from "@/lib/caiso/time";
import type { ReplayDayChoice } from "@/lib/grid/replay";
import { viewAt, wholeDay, type StoredDay } from "@/lib/grid/view-at";

/**
 * Working copies of the real components, for the design system pages. Each holds its own
 * state, so nothing here touches the live console or calls CAISO. The data is a stored day.
 */

const RUNS: Time = { runs: true, pace: 1 };
const noSubscribe = () => () => {};
const useToday = () => useSyncExternalStore(noSubscribe, () => pacificDate(new Date()), () => null);
const STEP = 5 * 60_000;

/** The flag between two consecutive readings. "Play the change" shows the field rising. */
export function RisingDemo({ stored, from, to }: { stored: StoredDay; from: string; to: string }) {
  const before = useMemo(() => viewAt(stored, from, "replay"), [stored, from]);
  const after = useMemo(() => viewAt(stored, to, "replay"), [stored, to]);
  const [view, setView] = useState(before);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!pending) return;
    // Two frames, so the before view is drawn before the field rises over it.
    const id = requestAnimationFrame(() => requestAnimationFrame(() => {
      setView(after);
      setPending(false);
    }));
    return () => cancelAnimationFrame(id);
  }, [pending, after]);
  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-ink p-3">
        <button
          type="button"
          onClick={() => {
            setView(before);
            setPending(true);
          }}
          className="h-target border border-ink bg-ink px-4 font-strong text-page focus-visible:outline-3 focus-visible:outline-offset-2"
        >
          Play the change
        </button>
        <p className="text-small">
          {view === after ? "After" : "Before"}. Under reduced motion the field changes at once.
        </p>
      </div>
      <TimeContext value={RUNS}>
        <RisingField view={view}>{(v) => <StatusHeader view={v} />}</RisingField>
      </TimeContext>
    </div>
  );
}

/** The time slider on its own, across a stored day. */
export function TimelineDemo({ stored, at }: { stored: StoredDay; at: string }) {
  const [now, setNow] = useState(at);
  const stretches = useMemo(() => wholeDay(stored).stretches, [stored]);
  return (
    <Timeline start={stored.day.intervals[0].t} now={now} stretches={stretches} alerts={stored.alerts} onSeek={(t) => setNow(t)} />
  );
}

export function SpeedDemo() {
  const [speed, setSpeed] = useState<Speed>(300);
  return <SpeedPicker speed={speed} onSpeed={setSpeed} className="max-w-[28rem]" />;
}

/** The day picker. Picking a day offers a link to replay it. */
export function CalendarDemo({ days, start }: { days: ReplayDayChoice[]; start: string }) {
  const [date, setDate] = useState(start);
  const today = useToday();
  return (
    <div className="flex flex-col gap-3">
      <DayCalendar date={date} today={today} days={days} onDate={setDate} className="max-w-[28rem]" />
      <p className="text-small">
        <Link href={`/replay/${date}`} className="underline">
          Replay this day
        </Link>
      </p>
    </div>
  );
}

/** All four replay controls with a clock of their own, on one stored day. */
export function ReplayDemo({ stored, days, date, at }: { stored: StoredDay; days: ReplayDayChoice[]; date: string; at: string }) {
  const start = stored.day.intervals[0].t;
  const end = Date.parse(stored.day.intervals.at(-1)!.t);
  const [now, setNow] = useState(Date.parse(at));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(300);
  const today = useToday();
  const router = useRouter();
  const stretches = useMemo(() => wholeDay(stored).stretches, [stored]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setNow((t) => {
        const next = t + speed * 250;
        if (next >= end) setPlaying(false);
        return Math.min(next, end);
      });
    }, 250);
    return () => clearInterval(id);
  }, [playing, speed, end]);

  const view = useMemo(() => {
    const reading = new Date(Math.floor(now / STEP) * STEP).toISOString();
    return viewAt(stored, reading, "replay");
  }, [stored, now]);

  return (
    <div className="flex flex-col gap-3">
      <ReplayControls
        start={start}
        now={new Date(now).toISOString()}
        days={days}
        today={today}
        date={date}
        stretches={stretches}
        alerts={stored.alerts}
        playing={playing}
        speed={speed}
        onDate={(d) => {
          if (d !== date) router.push(`/replay/${d}`);
        }}
        onPlaying={(play) => {
          if (play && now >= end) setNow(Date.parse(start));
          setPlaying(play);
        }}
        onSpeed={setSpeed}
        onSeek={(t) => setNow(Date.parse(t))}
      />
      <p className="text-small" aria-live="off">
        {view.status.level === "normal" ? "Normal" : view.status.level === "tight" ? "Tight" : view.status.level === "emergency" ? "Emergency" : "Delayed"}
        {". "}
        {view.status.reason}
      </p>
    </div>
  );
}
