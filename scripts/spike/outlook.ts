/**
 * Data spike: fetch each Today's Outlook report, live or for a past day,
 * and print what we get. Report names come from CAISO's own page script
 * (www.caiso.com/theme/js/outlook/outlook.js), not guesses.
 *
 *   pnpm tsx scripts/spike/outlook.ts                  # today (live)
 *   pnpm tsx scripts/spike/outlook.ts --date 2022-09-06
 */
import Papa from "papaparse";
import { z } from "zod";
import { outlookUrl } from "../../lib/caiso/http";
import { cachedFetch, networkRequests } from "../lib/cached-fetch";

const CSV_REPORTS = [
  "demand", // demand, day-ahead and hour-ahead forecasts
  "netdemand", // net demand and forecasts
  "fuelsource", // supply mix by fuel
  "storage", // batteries
  "co2", // emissions by source
  "rtm_forecast", // real-time forecasts
] as const;
const JSON_REPORTS = ["stats.txt"] as const;

const args = process.argv.slice(2);
const dateArg = args[args.indexOf("--date") + 1];
const date = args.includes("--date") ? dateArg : undefined;
if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("--date must be YYYY-MM-DD");

// Live files change every 5 minutes; key the cache by hour so reruns in a session reuse it.
const stamp = date ?? `current-${new Date().toISOString().slice(0, 13)}`;

// Loose shape check only. Strict schemas come with the data layer.
const timeCell = z.string().regex(/^\d{1,2}:\d{2}$/, "Time should be H:MM");
const numericOrBlank = z.string().refine((v) => v.trim() === "" || !Number.isNaN(Number(v)), "not numeric");

function summarizeCsv(report: string, text: string) {
  const parsed = Papa.parse<string[]>(text.trim(), { skipEmptyLines: true });
  const [header, ...rows] = parsed.data;
  console.log(`\n=== ${report}.csv  (${rows.length} rows x ${header.length} cols)`);
  console.log("columns:", header.join(" | "));

  // Outlook CSVs are wide: first column is a series name, the rest are times.
  // Detect which orientation this report uses.
  const timeHeaders = header.slice(1).filter((h) => timeCell.safeParse(h).success);
  const wide = timeHeaders.length > header.length / 2;
  console.log("orientation:", wide ? `wide (series per row, ${timeHeaders.length} time columns)` : "long (time per row)");

  if (wide) {
    console.log(`time range: ${header[1]} .. ${header[header.length - 1]}`);
    for (const row of rows) {
      const values = row.slice(1);
      const filled = values.filter((v) => v.trim() !== "");
      const bad = values.filter((v) => !numericOrBlank.safeParse(v).success);
      console.log(
        `  ${row[0].padEnd(36)} filled ${String(filled.length).padStart(3)}/${values.length}` +
          `  first ${values[0] ?? ""}  last ${filled.at(-1) ?? "(none)"}` +
          (bad.length ? `  NON-NUMERIC x${bad.length}: ${bad.slice(0, 3).join(",")}` : ""),
      );
    }
  } else {
    console.log("first:", rows[0]?.join(" | "));
    console.log("last: ", rows.at(-1)?.join(" | "));
  }
}

async function main() {
  console.log(`Today's Outlook spike for ${date ?? "today (live)"}`);
  const failures: string[] = [];

  for (const report of CSV_REPORTS) {
    const url = outlookUrl(report, date);
    try {
      const body = await cachedFetch(url, `outlook/${stamp}/${report}.csv`);
      summarizeCsv(report, new TextDecoder().decode(body));
    } catch (err) {
      failures.push(`${report}: ${(err as Error).message}`);
    }
  }

  for (const file of JSON_REPORTS) {
    const base = outlookUrl("x", date).replace(/x\.csv$/, "");
    const url = base + file;
    try {
      const body = await cachedFetch(url, `outlook/${stamp}/${file}`);
      console.log(`\n=== ${file}`);
      console.log(JSON.stringify(JSON.parse(new TextDecoder().decode(body)), null, 2));
    } catch (err) {
      failures.push(`${file}: ${(err as Error).message}`);
    }
  }

  console.log(`\nfailures: ${failures.length ? "\n  " + failures.join("\n  ") : "none"}`);
  console.log(`network requests this run: ${networkRequests}`);
}

main();
