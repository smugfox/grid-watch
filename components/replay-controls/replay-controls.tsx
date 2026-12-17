"use client";

import Link from "next/link";
import type { ReplayDayInfo } from "@/lib/grid/replay";
import { makeScale } from "../chart/plot";
import { time } from "../format";
import { ChevronDown } from "../icons/chevron-down";
import type { Stretch, View } from "../view";

const BOX = "h-target border border-ink px-3";
const STEP_MS = 5 * 60_000;

export const SPEEDS = [60, 300, 900] as const;
export type Speed = (typeof SPEEDS)[number];

/** Readings come every 5 minutes, so slower than this the page looks frozen. */
const SPEED_TEXT: Record<Speed, string> = {
  60: "Slow: 1 hour in 1 min",
  300: "Medium: 1 hour in 12 sec",
  900: "Fast: 1 hour in 4 sec",
};

const inRange = (from: string, to: string) => (d: ReplayDayInfo) => d.date >= from && d.date <= to;
/** Stress days first, starting with the heat wave. */
const GROUPS: { title: string; match: (d: ReplayDayInfo) => boolean }[] = [
  { title: "Heat wave, September 2022", match: inRange("2022-08-31", "2022-09-09") },
  { title: "Rotating outages, August 2020", match: inRange("2020-08-14", "2020-08-18") },
  { title: "Other stress days", match: (d) => d.kind === "stress" && d.date > "2022-09-09" },
  { title: "Normal days", match: (d) => d.kind === "normal" },
];

export type ReplayControlsProps = {
  view: View;
  days: ReplayDayInfo[];
  date: string;
  /** The level across the whole day, also what is still to come. */
  stretches: Stretch[];
  playing: boolean;
  speed: Speed;
  error?: string;
  liveHref: string;
  onDate: (date: string) => void;
  onPlaying: (playing: boolean) => void;
  onSpeed: (speed: Speed) => void;
  onSeek: (now: string) => void;
};

/** Day, play, speed, time slider, and a way back. Native controls for now; React Aria comes with the final version. */
export function ReplayControls(props: ReplayControlsProps) {
  const { view, days, date, stretches, playing, speed, error, liveHref } = props;
  const x = makeScale(view.day.intervals, [0, 1], 1).x;
  const start = Date.parse(view.day.intervals[0].t);
  const at = x(view.now);
  return (
    <div className="flex flex-col gap-2 bg-page text-ink desktop:flex-row desktop:items-center desktop:gap-6">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          className={`${BOX} w-24 shrink-0 cursor-pointer bg-ink font-strong text-page`}
          onClick={() => props.onPlaying(!playing)}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <Select label="Day to replay" value={date} onChange={props.onDate} className="grow desktop:w-[28vw] desktop:max-w-[27rem]">
          {GROUPS.map((g) => (
            <optgroup key={g.title} label={g.title}>
              {days.filter(g.match).map((d) => (
                <option key={d.date} value={d.date}>
                  {d.label}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </div>
      <div className="order-first min-w-0 grow desktop:order-none">
        <div className="relative h-6 rounded-round has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-current">
          <div className="absolute inset-x-0 top-1/2 border-t border-ink" />
          {/* Emergency is taller as well as red, so the two levels differ without color. */}
          {stretches.map((s) =>
            s.level === "tight" || s.level === "emergency" ? (
              <div
                key={s.from}
                className={`absolute top-1/2 -translate-y-1/2 border border-ink ${s.level === "tight" ? "h-2 bg-tight" : "h-4 bg-emergency"}`}
                style={{ left: `${x(s.from)}%`, width: `${x(s.to) - x(s.from)}%` }}
              />
            ) : null,
          )}
          <span
            className="absolute size-6 -translate-x-1/2 rounded-round border border-ink bg-page"
            style={{ left: `${at}%` }}
          />
          {/* The real slider, invisible on top of the drawn one. 8px wider each side so its thumb lines up. */}
          <input
            type="range"
            aria-label="Time of day"
            aria-valuetext={`${time(view.now)}, ${view.status.level}`}
            min={0}
            max={287}
            value={Math.floor((Date.parse(view.now) - start) / STEP_MS)}
            onChange={(e) => props.onSeek(new Date(start + Number(e.target.value) * STEP_MS).toISOString())}
            className="absolute top-1/2 -left-2 h-target w-[calc(100%+16px)] -translate-y-1/2 cursor-pointer opacity-0"
          />
        </div>
        <div className="relative flex justify-between text-axis">
          <span className={at < 20 ? "invisible" : ""}>12 am</span>
          <span
            className="absolute bg-page font-strong whitespace-nowrap"
            style={{ left: `${at}%`, transform: `translateX(-${at}%)` }}
          >
            {time(view.now)}
          </span>
          <span className={at > 60 ? "invisible" : ""}>12 am</span>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4">
        <Select
          label="Replay speed"
          value={String(speed)}
          onChange={(v) => props.onSpeed(Number(v) as Speed)}
          className="w-[17rem]"
        >
          {SPEEDS.map((s) => (
            <option key={s} value={s}>
              {SPEED_TEXT[s]}
            </option>
          ))}
        </Select>
        <Link href={liveHref} className="whitespace-nowrap underline">
          Back to live
        </Link>
      </div>
      {error && (
        <p role="alert" className="text-small font-strong">
          {error}
        </p>
      )}
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  className = "",
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span className={`relative min-w-0 ${className}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${BOX} w-full cursor-pointer appearance-none truncate rounded-none bg-page pr-8 text-ink`}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-icon-control -translate-y-1/2" />
    </span>
  );
}
