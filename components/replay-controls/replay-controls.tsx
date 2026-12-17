"use client";

import { Button } from "react-aria-components";
import type { ReplayDayChoice } from "@/lib/grid/replay";
import { PlayPause } from "../icons/play-pause";
import type { Stretch } from "../view";
import { DayCalendar } from "./day-calendar";
import { DayPicker } from "./day-picker";
import { SpeedPicker, type Speed } from "./speed-picker";
import { Timeline } from "./timeline";

export type ReplayControlsProps = {
  /** Midnight of the day, Pacific time. */
  start: string;
  now: string;
  days: ReplayDayChoice[];
  /** Today's Pacific date, the last day the calendar offers. Null until the browser knows it. */
  today?: string | null;
  date: string;
  /** The level across the whole day, also what is still to come. */
  stretches: Stretch[];
  playing: boolean;
  speed: Speed;
  /** The picked day is on its way. The page still shows the one before. */
  loading?: boolean;
  error?: string;
  onDate: (date: string) => void;
  onPlaying: (playing: boolean) => void;
  onSpeed: (speed: Speed) => void;
  /** `done` is false while the slider is still held, so the clock can wait. */
  onSeek: (now: string, done: boolean) => void;
};

/**
 * Day, play, timeline, speed: the order of a video player, and the tab order.
 * One row on desktop, two on a tablet, three on a phone. "Live" in the mode bar is the way back.
 */
export function ReplayControls(props: ReplayControlsProps) {
  const { start, now, playing, loading = false } = props;
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 bg-page text-ink tablet:grid-cols-[auto_minmax(0,1fr)_auto] desktop:grid-cols-[minmax(0,min(26vw,24rem))_auto_minmax(0,1fr)_auto] desktop:gap-x-6">
      {/* The notable days, and a calendar for any other. */}
      <div className="col-span-full flex min-w-0 gap-2 desktop:col-span-1">
        <DayPicker days={props.days} date={props.date} onDate={props.onDate} className="grow" />
        <DayCalendar date={props.date} today={props.today ?? null} onDate={props.onDate} />
      </div>
      <Button
        aria-label={playing ? "Pause" : "Play"}
        isDisabled={loading}
        onPress={() => props.onPlaying(!playing)}
        className="flex h-target w-target cursor-pointer items-center justify-center gap-2 border border-ink bg-ink font-strong text-page data-[disabled]:cursor-default data-[pressed]:bg-ink-muted tablet:w-auto tablet:px-4"
      >
        <PlayPause playing={playing} className="size-icon-control shrink-0" />
        {/* Both words share one spot, so the button keeps its width. */}
        <span className="hidden text-center tablet:grid">
          <span className={`[grid-area:1/1] ${playing ? "invisible" : ""}`}>Play</span>
          <span className={`[grid-area:1/1] ${playing ? "" : "invisible"}`}>Pause</span>
        </span>
      </Button>
      <Timeline start={start} now={now} stretches={props.stretches} loading={loading} onSeek={props.onSeek} />
      <SpeedPicker speed={props.speed} onSpeed={props.onSpeed} className="col-span-full tablet:col-span-1" />
      {props.error && (
        <p role="alert" className="col-span-full text-small font-strong">
          {props.error}
        </p>
      )}
    </div>
  );
}
