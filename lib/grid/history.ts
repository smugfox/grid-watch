/**
 * Any past day from CAISO's Today's Outlook history, fetched the first time someone asks for it.
 * Server-only. A past day never changes, so it is kept in the shared cache for good: CAISO sees
 * one set of requests per day, not one per visitor. Errors are thrown, not returned, so a CAISO
 * hiccup is never cached as a missing day.
 */
import "server-only";
import { cacheLife } from "next/cache";
import { CaisoHttpError, fetchCaisoText, outlookUrl } from "../caiso/http";
import { buildDay, REPORT_NAMES, type ReportTexts } from "./build-day";
import type { GridDay } from "./types";

/** A day from CAISO's history, or null if CAISO has no demand readings for it. */
export async function fetchHistoryDay(date: string): Promise<GridDay | null> {
  "use cache: remote";
  cacheLife("max");

  console.info(`[grid] fetching CAISO history for ${date}`);
  const entries = await Promise.all(
    REPORT_NAMES.map(async (name) => {
      const url = outlookUrl(name, date);
      const r = await fetchCaisoText(url);
      if (r.status === 404) return [name, null] as const;
      if (r.status !== 200) throw new CaisoHttpError(url, r.status, `${name}.csv for ${date}: HTTP ${r.status}`);
      return [name, r.text] as const;
    }),
  );
  const texts = Object.fromEntries(entries) as ReportTexts;
  if (texts.demand === null) return null;
  const { day } = buildDay(date, texts);
  return day.intervals.some((i) => i.demand !== null) ? day : null;
}
