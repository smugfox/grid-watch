/**
 * Run the status rules over every stored replay day, one 5-minute step at a
 * time, and report how often each level fires. The bar: normal days never
 * read "tight" from the numbers alone, and stress days escalate.
 *
 *   pnpm tsx scripts/calibrate-status.ts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { alertsForDay, REPLAY_DAYS, type StoredReplayDay } from "../lib/grid/replay";
import { formatPacificTime, getStatus, type StatusLevel } from "../lib/status";

const DIR = path.join(import.meta.dirname, "..", "data", "replay");
const levels: StatusLevel[] = ["normal", "tight", "emergency", "delayed"];
const pad = (s: string | number, n: number) => String(s).padEnd(n);

let falseAlarms = 0;
const missedStress: string[] = [];

console.log(
  pad("date", 12) + pad("kind", 8) + pad("numbers only: tight", 22) + pad("first tight", 14) + pad("min margin", 12) +
    "with alerts: " + levels.map((l) => l.slice(0, 5)).join(" / "),
);

for (const info of REPLAY_DAYS) {
  let day: StoredReplayDay;
  try {
    day = JSON.parse(readFileSync(path.join(DIR, `${info.date}.json`), "utf8"));
  } catch {
    console.log(pad(info.date, 12) + "not backfilled");
    continue;
  }
  const alerts = alertsForDay(info.date);
  const counts = Object.fromEntries(levels.map((l) => [l, 0])) as Record<StatusLevel, number>;
  let numbersTight = 0;
  let firstTight: string | null = null;
  let minMargin = Infinity;

  for (const iv of day.intervals) {
    if (iv.demand === null) continue;
    const plain = getStatus(day, [], iv.t);
    if (plain.level === "tight") {
      numbersTight++;
      firstTight ??= iv.t;
    }
    if (plain.headroom !== null) minMargin = Math.min(minMargin, plain.headroom - (plain.reserveRequirement ?? 0));
    counts[getStatus(day, alerts, iv.t).level]++;
  }

  if (info.kind === "normal" && numbersTight > 0) falseAlarms++;
  if (info.kind === "stress" && counts.tight + counts.emergency === 0) missedStress.push(info.date);

  console.log(
    pad(info.date, 12) +
      pad(info.kind, 8) +
      pad(numbersTight, 22) +
      pad(firstTight ? formatPacificTime(firstTight).replace(" PT", "") : "-", 14) +
      pad(Number.isFinite(minMargin) ? Math.round(minMargin) : "n/a", 12) +
      levels.map((l) => String(counts[l]).padStart(5)).join(" / "),
  );
}

console.log(`\nmin margin = smallest (RA capacity - demand - reserve requirement) seen, MW. Negative means tight.`);
console.log(`normal days with a false tight: ${falseAlarms}`);
console.log(`stress days that never escalated: ${missedStress.length ? missedStress.join(", ") : "none"}`);
if (falseAlarms || missedStress.length) process.exitCode = 1;
