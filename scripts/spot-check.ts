/**
 * Phase gate: pick 20 random values from the stored replay days and check
 * each one against the raw CAISO CSV in the fetch cache. Uses its own tiny
 * CSV reader and time conversion on purpose, so it doesn't share bugs with
 * the parser it checks.
 *
 *   pnpm tsx scripts/spot-check.ts [seed]
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { REPLAY_DAYS, type StoredReplayDay } from "../lib/grid/replay";
import type { Interval } from "../lib/grid/types";

const ROOT = path.join(import.meta.dirname, "..");
const CACHE = path.join(ROOT, "scripts", "spike", ".cache", "outlook");

// Field -> where CAISO has it.
const FIELDS: { name: string; get: (iv: Interval) => number | null; report: string; header: string }[] = [
  { name: "demand", get: (iv) => iv.demand, report: "demand", header: "current demand" },
  { name: "demandForecastDA", get: (iv) => iv.demandForecastDA, report: "demand", header: "day ahead forecast" },
  { name: "netDemand", get: (iv) => iv.netDemand, report: "netdemand", header: "net demand" },
  { name: "solar", get: (iv) => iv.fuel.solar, report: "fuelsource", header: "solar" },
  { name: "wind", get: (iv) => iv.fuel.wind, report: "fuelsource", header: "wind" },
  { name: "naturalGas", get: (iv) => iv.fuel.naturalGas, report: "fuelsource", header: "natural gas" },
  { name: "imports", get: (iv) => iv.fuel.imports, report: "fuelsource", header: "imports" },
  { name: "co2 natural gas", get: (iv) => iv.co2.naturalGas, report: "co2", header: "natural gas co2" },
  { name: "raCapacity", get: (iv) => iv.raCapacity, report: "rtm_forecast", header: "resource adequacy capacity forecast" },
];

// Small seeded PRNG so a run can be repeated.
let seed = Number(process.argv[2] ?? Date.now() % 100_000);
const firstSeed = seed;
const rand = () => ((seed = (seed * 1_103_515_245 + 12_345) % 2 ** 31) / 2 ** 31);
const pick = <T>(xs: T[]) => xs[Math.floor(rand() * xs.length)];

/** UTC ISO -> Pacific "MM/DD/YYYY" and "HH:MM", via Intl only. */
function pacific(iso: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return { date: `${p.month}/${p.day}/${p.year}`, hhmm: `${p.hour}:${p.minute}` };
}

function rawValue(date: string, report: string, header: string, iso: string): number | null | "no file" | "no row" {
  let text: string;
  try {
    text = readFileSync(path.join(CACHE, date, `${report}.csv`), "utf8");
  } catch {
    return "no file";
  }
  const lines = text.trim().split(/\r?\n/).map((l) => l.split(","));
  const col = lines[0].findIndex((h) => h.trim().toLowerCase() === header);
  if (col === -1) return "no file";
  const { date: mdy, hhmm } = pacific(iso);
  const want = report === "rtm_forecast" ? `${mdy} ${hhmm}` : hhmm;
  const row = lines.slice(1).find((r) => r[0].trim() === want);
  if (!row) return "no row";
  const v = row[col]?.trim() ?? "";
  return v === "" ? null : Number(v);
}

const stored = REPLAY_DAYS.map((d) => {
  try {
    return JSON.parse(readFileSync(path.join(ROOT, "data", "replay", `${d.date}.json`), "utf8")) as StoredReplayDay;
  } catch {
    return null;
  }
}).filter((d): d is StoredReplayDay => d !== null);

if (stored.length === 0) throw new Error("No replay days stored. Run scripts/backfill.ts first.");

let pass = 0;
let tries = 0;
let draws = 0;
console.log(`seed ${firstSeed}, ${stored.length} stored days\n`);
while (tries < 20 && draws++ < 1000) {
  const day = pick(stored);
  const iv = pick(day.intervals);
  const field = pick(FIELDS);
  const ours = field.get(iv);
  if (ours === null) continue; // only check values we actually serve
  tries++;
  const raw = rawValue(day.date, field.report, field.header, iv.t);
  const ok = raw === ours;
  if (ok) pass++;
  const { hhmm } = pacific(iv.t);
  console.log(
    `${ok ? "PASS" : "FAIL"}  ${day.date} ${hhmm} PT  ${field.name.padEnd(17)} ours ${String(ours).padStart(7)}  caiso ${String(raw).padStart(7)}`,
  );
}
console.log(`\n${pass}/${tries} match`);
if (pass !== tries || tries < 20) process.exitCode = 1;
