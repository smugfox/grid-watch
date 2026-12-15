/**
 * Data spike: one OASIS query (SLD_FCST, CAISO demand forecast) for a past
 * Pacific day, unzipped and parsed. Parameters match the gridstatus library.
 *
 *   pnpm tsx scripts/spike/oasis.ts [--date 2022-09-06] [--market DAM]
 *
 * Markets: 7DA, 2DA, DAM (day-ahead), RTM (real-time, needs execution_type),
 * ACTUAL. OASIS wants times in UTC as YYYYMMDDTHH:MM-0000.
 */
import Papa from "papaparse";
import { unzipSync } from "fflate";
import { OASIS_BASE } from "../../lib/caiso/http";
import { cachedFetch, networkRequests } from "../lib/cached-fetch";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) =>
  args.includes(name) ? args[args.indexOf(name) + 1] : fallback;
const date = opt("--date", "2022-09-06");
const market = opt("--market", "DAM");

/** Midnight Pacific for a calendar day, as a UTC Date. Handles PST/PDT. */
function pacificMidnightUtc(day: string): Date {
  for (const offset of [7, 8]) {
    const guess = new Date(`${day}T${String(offset).padStart(2, "0")}:00:00Z`);
    const local = guess.toLocaleString("en-US", { timeZone: "America/Los_Angeles", hour12: false });
    if (local.endsWith(", 24:00:00") || local.endsWith(", 00:00:00")) return guess;
  }
  throw new Error(`could not resolve Pacific midnight for ${day}`);
}

/** 2022-09-06T07:00:00.000Z -> 20220906T07:00-0000 */
const oasisTime = (d: Date) => {
  const iso = d.toISOString();
  return `${iso.slice(0, 10).replaceAll("-", "")}T${iso.slice(11, 16)}-0000`;
};

async function main() {
  const start = pacificMidnightUtc(date);
  const end = new Date(start.getTime() + 24 * 3600 * 1000); // ok for non-DST-change days
  const params = new URLSearchParams({
    resultformat: "6", // CSV inside the zip
    queryname: "SLD_FCST",
    version: "1",
    market_run_id: market,
    startdatetime: oasisTime(start),
    enddatetime: oasisTime(end),
  });
  // OASIS expects literal ':' in the times; URLSearchParams would encode it.
  const url = `${OASIS_BASE}/SingleZip?${params.toString().replaceAll("%3A", ":")}`;
  console.log(`OASIS SLD_FCST ${market} for ${date} (Pacific)\n${url}`);

  const zip = await cachedFetch(url, `oasis/SLD_FCST-${market}-${date}.zip`);
  const files = unzipSync(zip);
  for (const [name, bytes] of Object.entries(files)) {
    const text = new TextDecoder().decode(bytes);
    console.log(`\n=== ${name} (${bytes.length} bytes)`);
    if (name.endsWith(".xml")) {
      // OASIS reports errors as an XML file inside a 200 OK zip.
      console.log(text.slice(0, 800));
      continue;
    }
    const { data } = Papa.parse<Record<string, string>>(text.trim(), { header: true, skipEmptyLines: true });
    const columns = Object.keys(data[0] ?? {});
    console.log(`${data.length} rows\ncolumns: ${columns.join(" | ")}`);
    const areas = [...new Set(data.map((r) => r.TAC_AREA_NAME))];
    console.log(`TAC areas (${areas.length}): ${areas.join(", ")}`);
    const system = data.filter((r) => r.TAC_AREA_NAME === "CA ISO-TAC");
    system.sort((a, b) => a.INTERVALSTARTTIME_GMT.localeCompare(b.INTERVALSTARTTIME_GMT));
    console.log(`CA ISO-TAC rows: ${system.length}`);
    console.log("first:", system[0]);
    console.log("last: ", system.at(-1));
    const peak = system.reduce((p, r) => (Number(r.MW) > Number(p.MW) ? r : p), system[0]);
    console.log("peak: ", peak?.INTERVALSTARTTIME_GMT, peak?.MW);
  }
  console.log(`\nnetwork requests this run: ${networkRequests}`);
}

main();
