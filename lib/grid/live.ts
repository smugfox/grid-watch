/**
 * Today's live data. Server-only: the client never talks to CAISO.
 *
 * fetchLiveSnapshot() is cached for 5 minutes in a shared remote cache, so
 * CAISO sees at most one request per file every 5 minutes, no matter how many
 * people are watching. Status is computed per request against the real clock,
 * so an old cached copy shows as "delayed" rather than looking fresh.
 */
import "server-only";
import { cacheLife } from "next/cache";
import { ALERTS_URL, parseActiveEvents, type LiveAlerts } from "../caiso/alerts";
import { fetchCaisoText, outlookUrl } from "../caiso/http";
import { pacificDate } from "../caiso/time";
import { getStatus, type Status } from "../status";
import { buildDay, REPORT_NAMES, type Problem, type ReportTexts } from "./build-day";
import type { GridDay } from "./types";

export type LiveSnapshot = {
  day: GridDay;
  alerts: LiveAlerts | null;
  problems: Problem[];
  /** Newest Last-Modified across the Outlook files. */
  sourceUpdatedAt: string | null;
  fetchedAt: string;
};

export type LiveGrid = {
  state: "ok" | "delayed";
  status: Status;
} & LiveSnapshot;

/** The day the "current" files belong to, read from rtm_forecast's dated rows. */
function dayOfCurrentFiles(texts: ReportTexts, fallback: string): string {
  const m = texts.rtm_forecast?.match(/\n(\d{2})\/(\d{2})\/(\d{4}) /);
  return m ? `${m[3]}-${m[1]}-${m[2]}` : fallback;
}

export async function fetchLiveSnapshot(): Promise<LiveSnapshot> {
  "use cache: remote";
  cacheLife({ stale: 60, revalidate: 300, expire: 900 });

  const problems: Problem[] = [];
  const fetchedAt = new Date().toISOString();
  console.info(`[grid] fetching CAISO live files at ${fetchedAt}`);

  const [reports, alertsResult] = await Promise.all([
    Promise.all(
      REPORT_NAMES.map(async (name) => {
        try {
          const r = await fetchCaisoText(outlookUrl(name));
          if (r.status === 404) return { name, text: null, lastModified: null };
          if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
          return { name, text: r.text, lastModified: r.lastModified };
        } catch (err) {
          problems.push({ source: "outlook", message: `${name}.csv: ${(err as Error).message}` });
          return { name, text: null, lastModified: null };
        }
      }),
    ),
    fetchCaisoText(ALERTS_URL)
      .then((r) => {
        if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
        return parseActiveEvents(JSON.parse(r.text));
      })
      .catch((err: Error) => {
        problems.push({ source: "caiso-alerts-api", message: `alerts: ${err.message}` });
        return null;
      }),
  ]);

  const texts = Object.fromEntries(reports.map((r) => [r.name, r.text])) as ReportTexts;
  const date = dayOfCurrentFiles(texts, pacificDate(new Date(fetchedAt)));
  const built = buildDay(date, texts);
  problems.push(...built.problems);

  const modified = reports.map((r) => r.lastModified).filter((x): x is string => x !== null).sort();
  return { day: built.day, alerts: alertsResult, problems, sourceUpdatedAt: modified.at(-1) ?? null, fetchedAt };
}

export async function getLiveGrid(now: Date): Promise<LiveGrid> {
  const snapshot = await fetchLiveSnapshot();
  const alerts = snapshot.alerts ? [...snapshot.alerts.current, ...snapshot.alerts.upcoming] : [];
  const status = getStatus(snapshot.day, alerts, now.toISOString());
  const state = status.dataDelayed || snapshot.problems.length > 0 ? "delayed" : "ok";
  return { state, status, ...snapshot };
}
