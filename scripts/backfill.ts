/**
 * One-time backfill: fetch each replay day from Today's Outlook history,
 * build and check its GridDay, and write data/replay/{date}.json.
 *
 *   pnpm tsx scripts/backfill.ts            # all days in data/replay-days.json
 *   pnpm tsx scripts/backfill.ts 2022-09-06 # one day
 *   pnpm tsx scripts/backfill.ts --force    # rebuild days already written
 *
 * Raw responses are cached in scripts/spike/.cache/, so a rebuild after a
 * parser change makes no CAISO requests.
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { CaisoHttpError, outlookUrl } from "../lib/caiso/http";
import { buildDay, REPORT_NAMES, type ReportTexts } from "../lib/grid/build-day";
import { REPLAY_DAYS, type StoredReplayDay } from "../lib/grid/replay";
import { cachedFetch, networkRequests } from "./lib/cached-fetch";

const OUT_DIR = path.join(import.meta.dirname, "..", "data", "replay");
const MESSAGES_URL = "https://www.caiso.com/outlook/data/data-messages.json";

const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
const days = only.length ? REPLAY_DAYS.filter((d) => only.includes(d.date)) : REPLAY_DAYS;
if (only.length && days.length !== only.length) throw new Error("Unknown date: add it to data/replay-days.json first.");

const decode = (b: Uint8Array) => new TextDecoder().decode(b);

async function fetchReport(date: string, name: string): Promise<string | null> {
  try {
    return decode(await cachedFetch(outlookUrl(name, date), `outlook/${date}/${name}.csv`));
  } catch (err) {
    if (err instanceof CaisoHttpError && err.status === 404) return null;
    throw err;
  }
}

const messagesSchema = z.array(z.object({ date: z.string(), charts: z.array(z.string()), text: z.string() }));

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const messages = messagesSchema.parse(JSON.parse(decode(await cachedFetch(MESSAGES_URL, "outlook/data-messages.json"))));
  const failed: string[] = [];

  for (const info of days) {
    const file = path.join(OUT_DIR, `${info.date}.json`);
    if (existsSync(file) && !force) {
      console.log(`${info.date}  skip (exists)`);
      continue;
    }
    try {
      const texts = Object.fromEntries(
        await Promise.all(REPORT_NAMES.map(async (r) => [r, await fetchReport(info.date, r)] as const)),
      ) as ReportTexts;
      const { day, problems } = buildDay(info.date, texts);

      // Checks before we store anything.
      if (problems.length) throw new Error(problems.map((p) => p.message).join("; "));
      const withDemand = day.intervals.filter((iv) => iv.demand !== null).length;
      const expected = day.dstGap ? 288 : day.intervals.length >= 276 ? day.intervals.length : 288;
      if (withDemand < expected - 2) throw new Error(`only ${withDemand} intervals with demand (want ~${expected})`);

      const [y, m, d] = info.date.split("-");
      const notes = messages.filter((x) => x.date === `${m}/${d}/${y}`).map((x) => `${x.text} (${x.charts.join(", ")})`);
      const stored: StoredReplayDay = { ...day, notes, builtAt: new Date().toISOString() };
      await writeFile(file, JSON.stringify(stored) + "\n");
      const missing = day.missingReports.length ? `  missing: ${day.missingReports.join(", ")}` : "";
      console.log(`${info.date}  ok  ${day.intervals.length} intervals${missing}${notes.length ? "  notes: " + notes.length : ""}`);
    } catch (err) {
      failed.push(info.date);
      console.log(`${info.date}  FAILED  ${(err as Error).message}`);
    }
  }

  console.log(`\n${days.length - failed.length}/${days.length} days ok, ${networkRequests} CAISO requests`);
  if (failed.length) process.exitCode = 1;
}

main();
