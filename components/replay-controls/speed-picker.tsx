"use client";

import { memo } from "react";
import { Radio, RadioGroup } from "react-aria-components";

export const SPEEDS = [60, 300, 900] as const;
export type Speed = (typeof SPEEDS)[number];

/** Readings come every 5 minutes, so slower than this the page looks frozen. */
const NAMES: Record<Speed, [name: string, detail: string]> = {
  60: ["Slow", "1 hour in 1 minute"],
  300: ["Medium", "1 hour in 12 seconds"],
  900: ["Fast", "1 hour in 4 seconds"],
};

/** Three choices, all in view. */
export const SpeedPicker = memo(function SpeedPicker({
  speed,
  onSpeed,
  className = "",
}: {
  speed: Speed;
  onSpeed: (speed: Speed) => void;
  className?: string;
}) {
  return (
    <RadioGroup
      aria-label="Replay speed"
      orientation="horizontal"
      value={String(speed)}
      onChange={(v) => onSpeed(Number(v) as Speed)}
      className={`flex ${className}`}
    >
      {SPEEDS.map((s) => (
        <Radio
          key={s}
          value={String(s)}
          aria-label={NAMES[s].join(", ")}
          className="-ml-px grid h-target grow cursor-pointer basis-0 content-center justify-items-center border border-ink px-3 first:ml-0 data-[focus-visible]:z-10 data-[focus-visible]:outline-3 data-[focus-visible]:outline-offset-2 data-[focus-visible]:outline-ink data-[hovered]:bg-page-sunken data-[selected]:bg-ink data-[selected]:font-strong data-[selected]:text-page"
        >
          {NAMES[s][0]}
          {/* Holds the width of the bold word, so nothing shifts when it is picked. */}
          <span aria-hidden="true" className="invisible h-0 overflow-hidden font-strong">
            {NAMES[s][0]}
          </span>
        </Radio>
      ))}
    </RadioGroup>
  );
});
