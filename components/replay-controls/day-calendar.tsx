"use client";

import { parseDate } from "@internationalized/date";
import { memo, useEffect, useState } from "react";
import { z } from "zod";
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  Dialog,
  DialogTrigger,
  Heading,
  Popover,
} from "react-aria-components";
import { DAY_INDEX, type DayLevel } from "@/lib/grid/day-index";
import { dateLabel, FIRST_HISTORY_DAY, type ReplayDayChoice } from "@/lib/grid/replay";
import { CalendarIcon } from "../icons/calendar";
import { ChevronDown } from "../icons/chevron-down";

/**
 * Each day's worst level, drawn like the timeline: tight a thin bar, emergency a thicker one,
 * both outlined, so the level reads without color.
 */
const MARK = {
  tight: "h-[4px] bg-tight",
  emergency: "h-[8px] bg-emergency",
} as const;

function LevelMark({ level, className = "" }: { level: keyof typeof MARK; className?: string }) {
  return <span className={`block w-6 border border-current ${MARK[level]} ${className}`} aria-hidden="true" />;
}

const monthSchema = z.object({ days: z.record(z.string(), z.enum(["tight", "emergency"])) });

/** Months already fetched this visit. */
const fetched = new Map<string, Record<string, DayLevel>>();

/**
 * Marks for a month newer than data/day-index.json, from /api/day-levels. Older months come
 * from the index alone, with no request.
 */
function useMonthLevels(month: string): Record<string, DayLevel> {
  const [, rerender] = useState(0);
  const needed = `${month}-31` > DAY_INDEX.through;
  useEffect(() => {
    if (!needed || fetched.has(month)) return;
    let live = true;
    fetch(`/api/day-levels/${month}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((body) => {
        fetched.set(month, monthSchema.parse(body).days);
        if (live) rerender((n) => n + 1);
      })
      .catch(() => {}); // Marks are extra: without them the calendar still works.
    return () => {
      live = false;
    };
  }, [month, needed]);
  return fetched.get(month) ?? {};
}

/** The main events, offered as shortcuts under the calendar. */
const NOTABLE = ["2020-08-14", "2022-09-06", "2023-07-20"];

const BOX =
  "flex h-target cursor-pointer items-center border border-ink bg-page data-[hovered]:bg-page-sunken data-[pressed]:bg-page-sunken data-[disabled]:cursor-default data-[disabled]:opacity-40 data-[focus-visible]:outline-3 data-[focus-visible]:outline-offset-2 data-[focus-visible]:outline-ink";

/**
 * The day to replay: any day from April 10, 2018 to today. Days with alerts or outages are
 * marked in the calendar, and the main events have shortcuts. Remembered, so it sits out
 * every tick of the clock.
 */
export const DayCalendar = memo(function DayCalendar({
  date,
  today,
  days,
  onDate,
  className = "",
}: {
  date: string;
  /** Today's Pacific date; null until the browser knows it. */
  today: string | null;
  /** Days with a label of their own: the stored days and today so far. */
  days: ReplayDayChoice[];
  onDate: (date: string) => void;
  className?: string;
}) {
  const label = days.find((d) => d.date === date)?.label ?? dateLabel(date);
  // The month on show. It starts at the chosen day's month whenever the day changes.
  const [shown, setShown] = useState({ for: date, month: date.slice(0, 7) });
  const month = shown.for === date ? shown.month : date.slice(0, 7);
  const recent = useMonthLevels(month);
  const notable = NOTABLE.map((n) => days.find((d) => d.date === n)).filter((d) => d !== undefined);
  const pick = (next: string, close: () => void) => {
    close();
    if (next !== date) onDate(next);
  };

  return (
    <DialogTrigger>
      <Button aria-label={`Day to replay: ${label}`} className={`${BOX} min-w-0 gap-2 px-3 text-left ${className}`}>
        <span className="min-w-0 grow truncate">{label}</span>
        <CalendarIcon className="size-icon-control shrink-0" />
      </Button>
      <Popover offset={4} placement="bottom start" className="max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain border border-ink bg-page p-3 text-ink">
        {/* Focus goes straight to the selected day (autoFocus), never rests on the panel. unslop-anything-ignore focus-removed */}
        <Dialog aria-label="Pick a day to replay" className="outline-none">
          {({ close }) => (
            <>
              <Calendar
                autoFocus
                aria-label="Day to replay"
                value={parseDate(date)}
                minValue={parseDate(FIRST_HISTORY_DAY)}
                maxValue={today ? parseDate(today) : undefined}
                onChange={(d) => pick(d.toString(), close)}
                onFocusChange={(d) => setShown({ for: date, month: d.toString().slice(0, 7) })}
              >
                <header className="mb-2 flex items-center gap-2">
                  <Button slot="previous" aria-label="Previous month" className={`${BOX} w-target justify-center`}>
                    <ChevronDown className="size-icon-control rotate-90" />
                  </Button>
                  <Heading className="grow text-center font-strong" />
                  <Button slot="next" aria-label="Next month" className={`${BOX} w-target justify-center`}>
                    <ChevronDown className="size-icon-control -rotate-90" />
                  </Button>
                </header>
                <CalendarGrid className="border-collapse">
                  <CalendarGridHeader>
                    {(day) => <CalendarHeaderCell className="pb-1 text-small font-strong">{day}</CalendarHeaderCell>}
                  </CalendarGridHeader>
                  <CalendarGridBody>
                    {(d) => (
                      <CalendarCell
                        date={d}
                        className="relative flex size-target cursor-pointer flex-col items-center justify-center data-[outside-month]:hidden data-[hovered]:bg-page-sunken data-[disabled]:cursor-default data-[disabled]:text-ink-muted data-[disabled]:line-through data-[selected]:bg-ink data-[selected]:font-strong data-[selected]:text-page data-[focus-visible]:outline-3 data-[focus-visible]:-outline-offset-3 data-[focus-visible]:outline-ink"
                      >
                        {({ formattedDate }) => {
                          const level = DAY_INDEX.days[d.toString()] ?? recent[d.toString()];
                          return (
                            <>
                              <span className="-translate-y-1">{formattedDate}</span>
                              {level && <LevelMark level={level} className="absolute bottom-1" />}
                            </>
                          );
                        }}
                      </CalendarCell>
                    )}
                  </CalendarGridBody>
                </CalendarGrid>
              </Calendar>
              <ul className="mt-2 flex gap-4 text-small" aria-label="Key">
                <li className="flex items-center gap-2">
                  <LevelMark level="tight" />
                  Tight
                </li>
                <li className="flex items-center gap-2">
                  <LevelMark level="emergency" />
                  Emergency
                </li>
              </ul>
              <p className="mt-2 max-w-[19rem] text-small">
                {"Any day from April 10, 2018, when CAISO's history starts. Marks show each day at its worst, from CAISO's numbers since Aug 2021 and from alerts on the notable days."}
              </p>
              {notable.length > 0 && (
                <section className="mt-3 border-t border-line pt-2" aria-label="Notable days">
                  <h3 className="text-small font-strong">Notable days</h3>
                  <ul>
                    {notable.map((d) => (
                      <li key={d.date}>
                        <Button
                          onPress={() => pick(d.date, close)}
                          className="flex min-h-target w-full max-w-[19rem] cursor-pointer items-center text-left text-small underline data-[hovered]:bg-page-sunken data-[focus-visible]:outline-3 data-[focus-visible]:-outline-offset-3 data-[focus-visible]:outline-ink"
                        >
                          {d.label}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
});
