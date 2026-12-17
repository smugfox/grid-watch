"use client";

import { memo } from "react";
import {
  Button,
  Header,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Popover,
  Select,
  SelectValue,
} from "react-aria-components";
import type { ReplayDayChoice } from "@/lib/grid/replay";
import { Check } from "../icons/check";
import { ChevronDown } from "../icons/chevron-down";

const inRange = (from: string, to: string) => (d: ReplayDayChoice) => d.date >= from && d.date <= to;
/** Today first, when offered. Then stress days, starting with the heat wave. */
const GROUPS: { title: string; match: (d: ReplayDayChoice) => boolean }[] = [
  { title: "Today", match: (d) => d.kind === "today" },
  { title: "Picked from the calendar", match: (d) => d.kind === "other" },
  { title: "Heat wave, September 2022", match: inRange("2022-08-31", "2022-09-09") },
  { title: "Rotating outages, August 2020", match: inRange("2020-08-14", "2020-08-18") },
  { title: "Other stress days", match: (d) => d.kind === "stress" && d.date > "2022-09-09" },
  { title: "Normal days", match: (d) => d.kind === "normal" },
];

/** "Sep 6, 2022: record demand and EEA 3" -> the date, and what happened. */
function split(label: string): [string, string] {
  const [date, what = ""] = label.split(": ");
  return [date, what && what[0].toUpperCase() + what.slice(1)];
}

/** The stored days, grouped. Opens below the bar, or above it on a phone. Remembered, so it sits out every tick of the clock. */
export const DayPicker = memo(function DayPicker({
  days,
  date,
  onDate,
  className = "",
}: {
  days: ReplayDayChoice[];
  date: string;
  onDate: (date: string) => void;
  className?: string;
}) {
  return (
    <Select
      aria-label="Day to replay"
      value={date}
      onChange={(key) => key !== null && key !== date && onDate(String(key))}
      className={`min-w-0 ${className}`}
    >
      <Button className="flex h-target w-full cursor-pointer items-center gap-2 border border-ink bg-page px-3 text-left data-[hovered]:bg-page-sunken data-[pressed]:bg-page-sunken">
        <SelectValue className="min-w-0 grow truncate">{({ selectedText }) => selectedText}</SelectValue>
        <ChevronDown className="size-icon-control shrink-0" />
      </Button>
      <Popover
        offset={4}
        maxHeight={560}
        className="flex w-[max(var(--trigger-width),min(28rem,100vw-2rem))] flex-col border border-ink bg-page text-ink"
      >
        <ListBox className="min-h-0 grow overflow-y-auto overscroll-contain outline-none">
          {GROUPS.map((g) => (
            <ListBoxSection key={g.title} id={g.title}>
              <Header className="sticky top-0 z-10 border-b border-line bg-page px-3 pt-3 pb-1 text-small font-strong">
                {g.title}
              </Header>
              {days.filter(g.match).map((d) => {
                const [when, what] = split(d.label);
                return (
                  <ListBoxItem
                    key={d.date}
                    id={d.date}
                    textValue={d.label}
                    className="flex min-h-target cursor-pointer items-center gap-3 px-3 py-2 data-[focused]:bg-page-sunken outline-none data-[focus-visible]:outline-3 data-[focus-visible]:-outline-offset-3 data-[focus-visible]:outline-ink data-[selected]:font-strong"
                  >
                    {({ isSelected }) => (
                      <>
                        <span className="w-[6.25em] shrink-0 tablet:w-[7.5em]">{when}</span>
                        {/* "Normal day" under "Normal days" says nothing new. */}
                        <span className="min-w-0 grow">{d.kind !== "normal" && what}</span>
                        {isSelected && <Check className="size-icon-control shrink-0" />}
                      </>
                    )}
                  </ListBoxItem>
                );
              })}
            </ListBoxSection>
          ))}
        </ListBox>
      </Popover>
    </Select>
  );
});
