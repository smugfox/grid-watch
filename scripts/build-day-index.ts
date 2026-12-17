/**
 * Builds data/day-index.json: the worst level of every past day, for marking the replay calendar.
 *
 *   pnpm tsx scripts/build-day-index.ts            # up to yesterday
 *   pnpm tsx scripts/build-day-index.ts 2025-12-31 # up to a given day
 *
 * Stored replay days use their stored data and curated alerts. Every other day from Aug 6, 2021
 * (the first with a capacity forecast) reads one file, rtm_forecast.csv, which has demand, the
 * day-ahead forecast, capacity and the reserve requirement: all the status rule needs.
 * Files are cached in scripts/spike/.cache, so a rerun only fetches days it hasn't seen.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { outlookUrl } from "../lib/caiso/http";
import { addDays, pacificDate } from "../lib/caiso/time";
import { dayFromRtm } from "../lib/grid/day-from-rtm";
import { worstLevel, type DayLevel } from "../lib/grid/day-index";
import { alertsForDay, REPLAY_DAYS } from "../lib/grid/replay";
import type { GridDay } from "../lib/grid/types";
import { cachedFetch, networkRequests } from "./lib/cached-fetch";

const FIRST_CAPACITY_DAY = "2021-08-06";
const GAP_MS = 1_500; // static files; well under one request a second
const root = path.join(import.meta.dirname, "..");

async function main() {
  const through = process.argv[2] ?? addDays(pacificDate(new Date()), -1);
  const days: Record<string, DayLevel> = {};
  const stored = new Set(REPLAY_DAYS.map((d) => d.date));

  // Stored days, alerts included. Some are older than any capacity forecast.
  for (const date of stored) {
    const day = JSON.parse(readFileSync(path.join(root, "data/replay", `${date}.json`), "utf8")) as GridDay;
    const level = worstLevel(day, alertsForDay(date));
    if (level) days[date] = level;
  }

  const decoder = new TextDecoder();
  let checked = 0;
  const failed: string[] = [];
  let noFile = 0;
  for (let date = FIRST_CAPACITY_DAY; date <= through; date = addDays(date, 1)) {
    if (stored.has(date)) continue;
    try {
      const body = await cachedFetch(outlookUrl("rtm_forecast", date), `history/${date}/rtm_forecast.csv`, GAP_MS);
      const day = dayFromRtm(date, decoder.decode(body));
      const level = worstLevel(day, []);
      if (level) days[date] = level;
    } catch (err) {
      // Some early days have no capacity file: nothing to mark. Anything else is worth a look.
      if ((err as Error).message.startsWith("CAISO 404")) noFile++;
      else failed.push(`${date}: ${(err as Error).message}`);
    }
    if (++checked % 50 === 0) console.error(`  ${checked} days checked, through ${date}, ${networkRequests} fetched`);
  }

  const sorted = Object.fromEntries(Object.entries(days).sort(([a], [b]) => a.localeCompare(b)));
  const out = {
    _about:
      "Worst level of each past day, for the replay calendar. Only tight and emergency days are listed. Built by scripts/build-day-index.ts. Days outside the stored set come from CAISO's numbers alone.",
    from: FIRST_CAPACITY_DAY,
    through,
    days: sorted,
  };
  writeFileSync(path.join(root, "data/day-index.json"), JSON.stringify(out, null, 2) + "\n");

  const count = (l: DayLevel) => Object.values(sorted).filter((v) => v === l).length;
  console.log(`checked ${checked} days through ${through} (${noFile} had no capacity file): ${count("emergency")} emergency, ${count("tight")} tight`);
  if (failed.length) console.log(`failed (${failed.length}):\n${failed.join("\n")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
