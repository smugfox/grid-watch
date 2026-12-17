/**
 * The worst level each past day reached, for marking the replay calendar. Built by
 * scripts/build-day-index.ts into data/day-index.json; only tight and emergency days are listed.
 *
 * Stored days use their curated alerts. Other days have no alert history, so they come from
 * CAISO's numbers alone, which exist from Aug 6, 2021 (the first day with a capacity forecast).
 * Days before that, and days after `through`, are unmarked unless stored.
 */
import { z } from "zod";
import indexFile from "@/data/day-index.json";
import { addDays } from "../caiso/time";
import { dayLevels } from "./moments";
import type { Alert, GridDay } from "./types";

export type DayLevel = "tight" | "emergency";

const indexSchema = z.object({
  from: z.string(),
  through: z.string(),
  days: z.record(z.string(), z.enum(["tight", "emergency"])),
});

export const DAY_INDEX = indexSchema.parse(indexFile);

/** The worst level a day reached at any reading, or null if it stayed normal. Late data doesn't count. */
export function worstLevel(day: GridDay, alerts: Alert[]): DayLevel | null {
  const levels = new Set(dayLevels(day, alerts).stretches.map((s) => s.level));
  return levels.has("emergency") ? "emergency" : levels.has("tight") ? "tight" : null;
}

/** The days of a month ("YYYY-MM") that the index doesn't cover yet, up to yesterday. */
export function daysToWorkOut(month: string, today: string, index = DAY_INDEX): string[] {
  const out: string[] = [];
  for (let d = `${month}-01`; d.startsWith(month); d = addDays(d, 1)) {
    if (d > index.through && d >= index.from && d < today) out.push(d);
  }
  return out;
}
