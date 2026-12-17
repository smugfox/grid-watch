"use client";

import { parseDate } from "@internationalized/date";
import { memo } from "react";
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
import { FIRST_HISTORY_DAY } from "@/lib/grid/replay";
import { CalendarIcon } from "../icons/calendar";
import { ChevronDown } from "../icons/chevron-down";

const BOX = "flex h-target cursor-pointer items-center justify-center border border-ink bg-page data-[hovered]:bg-page-sunken data-[pressed]:bg-page-sunken data-[disabled]:cursor-default data-[disabled]:opacity-40 outline-none data-[focus-visible]:outline-3 data-[focus-visible]:outline-offset-2 data-[focus-visible]:outline-ink";

/**
 * Any day from April 10, 2018 to today, beside the list of notable days. Days outside the list
 * come from CAISO's history. Remembered, so it sits out every tick of the clock.
 */
export const DayCalendar = memo(function DayCalendar({
  date,
  today,
  onDate,
}: {
  date: string;
  /** Today's Pacific date; null until the browser knows it. */
  today: string | null;
  onDate: (date: string) => void;
}) {
  return (
    <DialogTrigger>
      <Button aria-label="Pick any day" className={`${BOX} w-target shrink-0`}>
        <CalendarIcon className="size-icon-control" />
      </Button>
      <Popover offset={4} placement="bottom end" className="border border-ink bg-page p-3 text-ink">
        <Dialog aria-label="Pick any day" className="outline-none">
          {({ close }) => (
            <Calendar
              aria-label="Day to replay"
              value={parseDate(date)}
              minValue={parseDate(FIRST_HISTORY_DAY)}
              maxValue={today ? parseDate(today) : undefined}
              onChange={(d) => {
                close();
                if (d.toString() !== date) onDate(d.toString());
              }}
            >
              <header className="mb-2 flex items-center gap-2">
                <Button slot="previous" aria-label="Previous month" className={`${BOX} w-target`}>
                  <ChevronDown className="size-icon-control rotate-90" />
                </Button>
                <Heading className="grow text-center font-strong" />
                <Button slot="next" aria-label="Next month" className={`${BOX} w-target`}>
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
                      className="flex size-target cursor-pointer items-center justify-center outline-none data-[outside-month]:hidden data-[hovered]:bg-page-sunken data-[disabled]:cursor-default data-[disabled]:text-ink-muted data-[disabled]:line-through data-[selected]:bg-ink data-[selected]:font-strong data-[selected]:text-page data-[focus-visible]:outline-3 data-[focus-visible]:-outline-offset-3 data-[focus-visible]:outline-ink"
                    />
                  )}
                </CalendarGridBody>
              </CalendarGrid>
              <p className="mt-2 max-w-[18rem] text-small">{"From April 10, 2018, when CAISO's history starts, to today."}</p>
            </Calendar>
          )}
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
});
