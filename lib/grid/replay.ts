/**
 * Replay data: the curated alert history (data/alerts.json), the list of
 * replay days (data/replay-days.json) and the stored days (data/replay/*.json).
 * All three are committed files; there is no database in v1.
 */
import { z } from "zod";
import alertsFile from "@/data/alerts.json";
import replayDaysFile from "@/data/replay-days.json";
import { addDays, pacificToUtc } from "../caiso/time";
import type { Alert, GridDay } from "./types";

const isoWithOffset = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/)
  .transform((s) => new Date(s).toISOString());

const curatedAlertSchema = z.object({
  id: z.string(),
  level: z.enum(["flex", "rmo", "eea_watch", "eea_1", "eea_2", "eea_3", "other"]),
  label: z.string(),
  start: isoWithOffset,
  end: isoWithOffset,
  sourceUrl: z.url(),
  note: z.string().optional(),
});

export const alertsFileSchema = z.object({ alerts: z.array(curatedAlertSchema) });

export const replayDaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  label: z.string(),
  kind: z.enum(["stress", "normal"]),
});
export const replayDaysFileSchema = z.object({ days: z.array(replayDaySchema) });
export type ReplayDayInfo = z.infer<typeof replayDaySchema>;

/** A day the replay picker offers: a stored day, or today so far (built from live data). */
export type ReplayDayChoice = { date: string; label: string; kind: ReplayDayInfo["kind"] | "today" };

const dateLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** Today's entry in the picker, labeled like the stored days: "Dec 17, 2026: today so far". */
export function todayChoice(date: string): ReplayDayChoice {
  return { date, label: `${dateLabel.format(new Date(`${date}T12:00:00Z`))}: today so far`, kind: "today" };
}

/** What the backfill writes to data/replay/{date}.json. */
export type StoredReplayDay = GridDay & {
  /** CAISO's own data-quality notes for this date (data-messages.json). */
  notes: string[];
  builtAt: string;
};

export const CURATED_ALERTS: Alert[] = alertsFileSchema.parse(alertsFile).alerts.map((a) => ({
  id: a.id,
  level: a.level,
  label: a.label,
  start: a.start,
  end: a.end,
  source: "curated",
  sourceUrl: a.sourceUrl,
  messages: a.note ? [a.note] : undefined,
}));

export const REPLAY_DAYS: ReplayDayInfo[] = replayDaysFileSchema.parse(replayDaysFile).days;

/** Curated alerts that overlap a Pacific day. */
export function alertsForDay(date: string, alerts: Alert[] = CURATED_ALERTS): Alert[] {
  const from = Date.parse(pacificToUtc(date, "00:00")!);
  const to = Date.parse(pacificToUtc(addDays(date, 1), "00:00")!);
  return alerts.filter((a) => Date.parse(a.start) < to && (a.end === null || Date.parse(a.end) > from));
}
