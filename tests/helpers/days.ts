import { readFileSync } from "node:fs";
import path from "node:path";
import { alertsForDay } from "@/lib/grid/replay";
import type { GridDay, Interval } from "@/lib/grid/types";
import type { StoredDay } from "@/lib/grid/view-at";

const root = path.join(import.meta.dirname, "../..");

/** A backfilled replay day with its curated alerts. */
export function storedDay(date: string): StoredDay {
  const day = JSON.parse(readFileSync(path.join(root, "data/replay", `${date}.json`), "utf8")) as GridDay;
  return { day, alerts: alertsForDay(date) };
}

/** The interval at a Pacific time like "17:30" on a stored day, as UTC ISO. */
export function at(day: GridDay, hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const iv = day.intervals[(h * 60 + m) / 5];
  if (!iv) throw new Error(`no interval at ${hhmm}`);
  return iv.t;
}

export const ACTUAL_KEYS = ["demand", "netDemand", "demandResponse", "co2Total"] as const satisfies (keyof Interval)[];
