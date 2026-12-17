/**
 * Levels for days newer than data/day-index.json, worked out on request so the calendar keeps
 * marking new days without a cron job or a rerun of the script. Server-only.
 *
 * Each day reads one file, rtm_forecast.csv, and is kept in the shared cache for good: a past
 * day never changes, so CAISO sees one request per day, not one per visitor. Errors are thrown
 * from the per-day function, so a CAISO hiccup is never cached as a normal day.
 */
import "server-only";
import { cacheLife } from "next/cache";
import { CaisoHttpError, fetchCaisoText, outlookUrl } from "../caiso/http";
import { dayFromRtm } from "./day-from-rtm";
import { daysToWorkOut, worstLevel, type DayLevel } from "./day-index";

/** A past day's worst level from CAISO's numbers alone, or null if normal or CAISO has no file. */
export async function historyDayLevel(date: string): Promise<DayLevel | null> {
  "use cache: remote";
  cacheLife("max");

  const url = outlookUrl("rtm_forecast", date);
  const r = await fetchCaisoText(url);
  if (r.status === 404) return null;
  if (r.status !== 200) throw new CaisoHttpError(url, r.status, `rtm_forecast.csv for ${date}: HTTP ${r.status}`);
  return worstLevel(dayFromRtm(date, r.text), []);
}

export type MonthLevels = { days: Record<string, DayLevel>; complete: boolean };

/** Levels for a month's days beyond the index. A few at a time, to stay polite to CAISO. */
export async function monthLevels(month: string, today: string): Promise<MonthLevels> {
  const queue = daysToWorkOut(month, today);
  const days: Record<string, DayLevel> = {};
  let complete = true;
  const worker = async () => {
    for (let d = queue.shift(); d; d = queue.shift()) {
      try {
        const level = await historyDayLevel(d);
        if (level) days[d] = level;
      } catch (err) {
        complete = false;
        console.error(`[grid] level for ${d} failed`, err);
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  return { days, complete };
}
