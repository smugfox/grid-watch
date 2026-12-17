/**
 * Notable moments for the event log, worked out from the day and its alerts.
 * Only what has happened by `now` is returned, so the log never shows the future.
 */
import { mw } from "../format";
import { getStatus } from "../status";
import { alertMeaning } from "./alert-meaning";
import type { Alert, Fuel, GridDay, Interval } from "./types";
import type { Moment, Stretch } from "./view";

const FIVE_MINUTES = 5 * 60_000;

export type DayLevels = {
  /** Each change of level, as a moment. */
  changes: Moment[];
  /** The day cut into stretches at one level. */
  stretches: Stretch[];
  /** The longest reason at each level, to keep room for them in replay. */
  longestReasons: string[];
};

/**
 * The level at every interval with actual demand. Runs `getStatus` once per interval
 * (288 a day), so callers that redraw often should work it out once and pass it on.
 */
export function dayLevels(day: GridDay, alerts: Alert[]): DayLevels {
  const changes: Moment[] = [];
  const stretches: Stretch[] = [];
  const longest = new Map<string, string>();
  let level: string | null = null;
  for (const i of day.intervals) {
    if (i.demand === null) continue;
    const { level: next, reason } = getStatus(day, alerts, i.t);
    if (reason.length > (longest.get(next)?.length ?? 0)) longest.set(next, reason);
    if (level !== null && next !== level) changes.push({ t: i.t, text: "Level changed to", level: next });
    const last = stretches.at(-1);
    const to = new Date(Date.parse(i.t) + FIVE_MINUTES).toISOString();
    if (last?.level === next) last.to = to;
    else stretches.push({ from: i.t, to, level: next });
    level = next;
  }
  return { changes, stretches, longestReasons: [...longest.values()] };
}

/**
 * Notable moments up to `now`, oldest first: the day's extremes so far, demand passing
 * forecast capacity, demand response turning on, alerts starting and ending, and level changes.
 * Pass `changes` from `dayLevels` to skip working them out again.
 */
export function getMoments(
  day: GridDay,
  alerts: Alert[],
  now: string,
  changes: Moment[] = dayLevels(day, alerts).changes,
): Moment[] {
  const nowMs = Date.parse(now);
  const iv = day.intervals.filter((i) => i.demand !== null && Date.parse(i.t) <= nowMs);
  if (iv.length === 0) return [];
  const latest = Date.parse(iv[iv.length - 1].t);
  const moments: Moment[] = [];

  // Extremes of the day so far. Skipped if set before 8 am (left over from the night
  // before, so not news) or if the latest reading is still setting it.
  const morning = Date.parse(day.intervals[0].t) + 8 * 60 * 60_000;
  const extreme = (text: string, sign: 1 | -1, get: (i: Interval) => number | null, note?: string) => {
    const score = (i: Interval) => sign * (get(i) ?? -sign * Infinity);
    const best = iv.reduce((a, b) => (score(b) > score(a) ? b : a));
    const v = get(best);
    if (v !== null && best !== iv.at(-1) && Date.parse(best.t) >= morning) {
      moments.push({ t: best.t, text, value: mw(v), ...(note && { note }) });
    }
  };
  const fuel = (key: Fuel) => (i: Interval) => i.fuel[key];
  extreme("Highest demand so far", 1, (i) => i.demand);
  extreme("Lowest net demand so far", -1, (i) => i.netDemand, "The least left after solar and wind");
  extreme("Highest net demand so far", 1, (i) => i.netDemand, "The most left after solar and wind");
  extreme("Highest solar so far", 1, fuel("solar"));

  const over = iv.find((i) => i.raCapacity !== null && i.demand !== null && i.demand > i.raCapacity);
  if (over) {
    moments.push({
      t: over.t,
      text: "Demand passed forecast capacity",
      value: mw(over.demand ?? 0),
      note: "More power in use than CAISO expected to have",
    });
  }
  const response = iv.find((i) => i.demandResponse !== null && i.demandResponse > 0);
  if (response) moments.push({ t: response.t, text: "Demand response turned on", note: "Customers who signed up cut back" });

  const dayStart = Date.parse(day.intervals[0].t);
  for (const a of alerts) {
    const start = Date.parse(a.start);
    if (start > nowMs) continue; // upcoming
    if (start >= dayStart) {
      const note = alertMeaning(a);
      moments.push({ t: a.start, text: `${a.label} started`, alert: true, ...(note && { note }) });
    }
    if (a.end && Date.parse(a.end) <= nowMs) moments.push({ t: a.end, text: `${a.label} ended`, alert: true });
  }
  // Last, so a level change comes first among things that happened together: the log runs newest first.
  moments.push(...changes.filter((m) => Date.parse(m.t) <= latest));
  return moments.sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
}
