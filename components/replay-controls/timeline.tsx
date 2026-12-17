"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { Slider, SliderThumb, SliderTrack } from "react-aria-components";
import { time } from "../format";
import type { Alert } from "@/lib/grid/types";
import type { Stretch } from "../view";

const STEP_MS = 5 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
const LAST = 287;
const HOUR = 12;

/**
 * The whole day as a slider, with tight and emergency marked on it. Arrow keys
 * move 5 minutes, Page Up and Page Down an hour, Home and End to the ends.
 */
export function Timeline({
  start: startIso,
  now,
  stretches,
  alerts = [],
  loading = false,
  onSeek,
  className = "",
}: {
  /** Midnight of the day, Pacific time. */
  start: string;
  now: string;
  stretches: Stretch[];
  /** The day's alerts, to name the emergency step. */
  alerts?: Alert[];
  loading?: boolean;
  /** `done` is false while the thumb is still held. */
  onSeek: (now: string, done: boolean) => void;
  className?: string;
}) {
  const start = Date.parse(startIso);
  const x = (iso: string) => Math.min(100, Math.max(0, ((Date.parse(iso) - start) / DAY_MS) * 100));
  const step = Math.min(LAST, Math.max(0, Math.floor((Date.parse(now) - start) / STEP_MS)));
  const at = (step / LAST) * 100;
  const seek = (to: number, done: boolean) =>
    onSeek(new Date(start + Math.min(LAST, Math.max(0, to)) * STEP_MS).toISOString(), done);

  // Some screen readers set the value directly. That never counts as holding, or the clock would wait forever.
  const pressed = useRef(false);

  // The slider would read out "217". Say the time and the level instead.
  const input = useRef<HTMLInputElement>(null);
  const level = stretches.find((s) => now >= s.from && now < s.to)?.level ?? "no data";
  const eea = emergencyStepAt(alerts, now);
  const spoken = `${time(now)}, ${level}${level === "emergency" && eea ? `, step ${eea} of 3` : ""}`;
  useEffect(() => input.current?.setAttribute("aria-valuetext", spoken));

  // The end labels step aside only when the moving time actually reaches them, measured after each move.
  const first = useRef<HTMLSpanElement>(null);
  const moving = useRef<HTMLSpanElement>(null);
  const last = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => clearEnds(first.current, moving.current, last.current));
  useEffect(() => {
    const onResize = () => clearEnds(first.current, moving.current, last.current);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <Slider
      aria-label="Time of day"
      minValue={0}
      maxValue={LAST}
      value={step}
      isDisabled={loading}
      onChange={(v) => seek(v, !pressed.current)}
      onChangeEnd={(v) => {
        pressed.current = false;
        seek(v, true);
      }}
      className={`min-w-0 ${className}`}
    >
      <div
        onPointerDownCapture={() => {
          pressed.current = true;
        }}
        onKeyDownCapture={(e) => {
          const by = { PageUp: HOUR, PageDown: -HOUR }[e.key];
          if (by === undefined || loading) return;
          e.preventDefault();
          e.stopPropagation();
          seek(step + by, true);
        }}
      >
        {/* Drawn 24px tall, but 44px tall to a finger. */}
        <SliderTrack className="relative h-6 cursor-pointer before:absolute before:-inset-x-2 before:-inset-y-[10px]">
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
          <SliderThumb
            inputRef={input}
            className="top-1/2 size-6 cursor-grab rounded-round border-2 border-ink bg-page data-[dragging]:cursor-grabbing data-[focus-visible]:outline-3 data-[focus-visible]:outline-offset-2 data-[focus-visible]:outline-ink"
          />
        </SliderTrack>
      </div>
      <div className="pointer-events-none relative flex justify-between text-axis" aria-hidden="true">
        <span ref={first}>12 am</span>
        <span
          ref={moving}
          className="absolute font-strong whitespace-nowrap"
          style={{ left: `${at}%`, transform: `translateX(-${at}%)` }}
        >
          {loading ? "Loading" : time(now)}
        </span>
        <span ref={last}>12 am</span>
      </div>
    </Slider>
  );
}

/** Hides an end label while the moving time sits on it or within 8px of it. */
function clearEnds(first: HTMLElement | null, moving: HTMLElement | null, last: HTMLElement | null) {
  if (!first || !moving || !last) return;
  const m = moving.getBoundingClientRect();
  const gap = 8;
  first.style.visibility = first.getBoundingClientRect().right + gap > m.left ? "hidden" : "";
  last.style.visibility = last.getBoundingClientRect().left - gap < m.right ? "hidden" : "";
}

/** The highest EEA step in effect at a moment, from the day's alerts. */
function emergencyStepAt(alerts: Alert[], now: string): 1 | 2 | 3 | null {
  const at = Date.parse(now);
  const on = (level: Alert["level"]) =>
    alerts.some((a) => a.level === level && Date.parse(a.start) <= at && (a.end === null || Date.parse(a.end) > at));
  return on("eea_3") ? 3 : on("eea_2") ? 2 : on("eea_1") ? 1 : null;
}
