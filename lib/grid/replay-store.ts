/**
 * Read stored replay days (data/replay/{date}.json). Server-only. Days are
 * read at build time and prerendered, so production never reads the disk.
 */
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import { alertsForDay, REPLAY_DAYS, type StoredReplayDay } from "./replay";
import type { Alert, GridDay } from "./types";

export type ReplayDayResponse = {
  day: GridDay;
  alerts: Alert[];
  label: string;
  kind: "stress" | "normal";
  notes: string[];
};

export async function getReplayDay(date: string): Promise<ReplayDayResponse | null> {
  "use cache";
  cacheLife("max");

  const info = REPLAY_DAYS.find((d) => d.date === date);
  if (!info) return null;
  const file = path.join(process.cwd(), "data", "replay", `${date}.json`);
  const stored = JSON.parse(await readFile(file, "utf8")) as StoredReplayDay;
  if (stored.date !== date || !Array.isArray(stored.intervals)) {
    throw new Error(`data/replay/${date}.json is malformed; rerun the backfill`);
  }
  const { notes, intervals, source, dstGap, missingReports } = stored;
  const day: GridDay = { date, intervals, source, dstGap, missingReports };
  return { day, alerts: alertsForDay(date), label: info.label, kind: info.kind, notes };
}
