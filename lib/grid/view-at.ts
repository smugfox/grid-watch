/**
 * Builds the `View` every console section receives. Runs on the server and in the browser.
 *
 * `viewAt` decides what is known at a moment of a stored day: readings and alerts after
 * `now` are hidden, so a mistake here would show the future. tests/view-at.test.ts checks it.
 */
import type { LiveAlerts } from "../caiso/alerts";
import { getStatus } from "../status";
import { dayLevels, getMoments, type DayLevels } from "./moments";
import type { Alert, GridDay, Interval } from "./types";
import type { View } from "./view";

/** A day to replay. `alertsKnown: false` marks a day without alert history. */
export type StoredDay = { day: GridDay; alerts: Alert[]; alertsKnown?: boolean };

const wholeDays = new WeakMap<StoredDay, DayLevels>();

/** The level across a whole stored day. Worked out once per day, so moving the slider stays quick. */
export function wholeDay(stored: StoredDay): DayLevels {
  const cached = wholeDays.get(stored);
  if (cached) return cached;
  const result = dayLevels(stored.day, stored.alerts);
  wholeDays.set(stored, result);
  return result;
}

const HOUR = 60 * 60_000;

/**
 * The last reading of a day, where replay stops. For a stored day that is the end of the day;
 * for today so far it is the latest reading, so replay never runs into hours that haven't happened.
 */
export function lastReading({ day }: StoredDay): number {
  for (let i = day.intervals.length - 1; i >= 0; i--) {
    if (day.intervals[i].demand !== null) return Date.parse(day.intervals[i].t);
  }
  return day.intervals.length > 0 ? Date.parse(day.intervals[0].t) : 0;
}

/**
 * Where replay starts on a day: an hour before the first Flex Alert or emergency, or noon on a day
 * without one. Never after the last reading.
 */
export function openingMoment(stored: StoredDay): number {
  const { day, alerts } = stored;
  const midnight = Date.parse(day.intervals[0].t);
  const starts = alerts.filter((a) => /^(flex|eea_[123])$/.test(a.level)).map((a) => Date.parse(a.start));
  const opening = starts.length > 0 ? Math.max(midnight, Math.min(...starts) - HOUR) : midnight + 12 * HOUR;
  return Math.min(opening, lastReading(stored));
}

/** A stored day as it looked at `now`: later readings and alerts are hidden. */
export function viewAt(
  stored: StoredDay,
  now: string,
  mode: View["mode"],
  { lateBy = 0, failed }: { lateBy?: number; failed?: "co2" } = {},
): View {
  const cutoff = Date.parse(now) - lateBy * 60_000;
  const day: GridDay = {
    ...stored.day,
    missingReports: failed ? [...stored.day.missingReports, failed] : stored.day.missingReports,
    intervals: stored.day.intervals.map((iv) => {
      // Past readings pass through as they are: the charts remember work per interval object.
      const known = Date.parse(iv.t) <= cutoff ? iv : hideActuals(iv);
      return failed ? { ...known, co2: allNull(known.co2), co2Total: null } : known;
    }),
  };
  const alerts = stored.alerts.filter((a) => Date.parse(a.start) <= Date.parse(now));
  const whole = wholeDay(stored);
  const status = getStatus(day, alerts, now);
  return {
    mode,
    day,
    now,
    status,
    alerts: activeFirst(alerts, status.activeAlerts),
    alertsInDay: mode === "replay" ? stored.alerts.length : alerts.length,
    longestReasons: mode === "replay" ? whole.longestReasons : undefined,
    ...(stored.alertsKnown === false && { alertsUnknown: true }),
    moments: getMoments(day, alerts, now, whole.changes),
  };
}

/** What the live page needs from `/api/grid`, or from `getLiveGrid` on the server. */
export type LiveData = { day: GridDay; alerts: LiveAlerts | null };

/**
 * Today's live view at `now`. Status is worked out again here, against the clock,
 * so data that stops arriving turns the page delayed instead of looking fresh.
 * Pass `levels` from `dayLevels` to reuse them while the day hasn't changed.
 */
export function liveView(data: LiveData, now: string, levels: DayLevels = dayLevels(data.day, liveAlerts(data))): View {
  const alerts = liveAlerts(data);
  const status = getStatus(data.day, alerts, now);
  return {
    mode: "live",
    day: data.day,
    now,
    status,
    alerts: activeFirst(alerts, status.activeAlerts),
    alertsInDay: alerts.length,
    alertsMissing: data.alerts === null,
    moments: getMoments(data.day, alerts, now, levels.changes),
  };
}

/** Current and upcoming alerts from CAISO's alerts API. Empty if the API failed. */
export const liveAlerts = (data: LiveData): Alert[] =>
  data.alerts ? [...data.alerts.current, ...data.alerts.upcoming] : [];

/** Active alerts first, most severe first, then the rest: ended, replaced or upcoming. */
function activeFirst(alerts: Alert[], active: Alert[]): Alert[] {
  return [...active, ...alerts.filter((a) => !active.includes(a))];
}

const allNull = <K extends string>(r: Record<K, number | null>) =>
  Object.fromEntries(Object.keys(r).map((k) => [k, null])) as Record<K, null>;

const hideActuals = (iv: Interval): Interval => ({
  ...iv,
  demand: null,
  netDemand: null,
  demandResponse: null,
  fuel: allNull(iv.fuel),
  co2: allNull(iv.co2),
  co2Total: null,
});
