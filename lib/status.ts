/**
 * Grid status: normal, tight, emergency or delayed, always with a
 * one-sentence reason. Pure function: the same inputs give the same answer,
 * live or in replay. Rules and their calibration: docs/data-notes.md.
 *
 * - Emergency: an EEA 1, 2 or 3 is in effect.
 * - Tight: a Flex Alert, EEA Watch or RMO is in effect, or the margin
 *   (CAISO's RA capacity forecast minus demand) is below the reserve
 *   requirement now, or is forecast to drop below it later today.
 * - Delayed: no demand data, or the latest is over 15 minutes old.
 *   Alerts still escalate a delayed status.
 * - Normal: none of the above.
 */
import { EMERGENCY_LEVELS, TIGHT_LEVELS, type Alert, type GridDay, type Interval } from "./grid/types";

export type StatusLevel = "normal" | "tight" | "emergency" | "delayed";

export type Status = {
  level: StatusLevel;
  /** One plain sentence. Never empty. */
  reason: string;
  /** The interval the status describes (latest actual at or before now). */
  asOf: string | null;
  /** MW. RA capacity forecast minus demand, if both are known. */
  headroom: number | null;
  reserveRequirement: number | null;
  /** When the forecast margin is smallest for the rest of the day. */
  tightestAt: string | null;
  activeAlerts: Alert[];
  dataDelayed: boolean;
};

export const STALE_AFTER_MINUTES = 15;

const mw = (n: number) => `${Math.round(Math.abs(n)).toLocaleString("en-US")} MW`;

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** "2022-09-07T01:05:00Z" -> "6:05 pm PT". Always labeled. */
export function formatPacificTime(iso: string): string {
  return `${timeFormatter.format(new Date(iso)).replace(" AM", " am").replace(" PM", " pm")} PT`;
}

const ALERT_ORDER = ["eea_3", "eea_2", "eea_1", "eea_watch", "flex", "rmo", "other"];

function activeAt(alerts: Alert[], now: string): Alert[] {
  const t = Date.parse(now);
  return alerts
    .filter((a) => Date.parse(a.start) <= t && (a.end === null || t < Date.parse(a.end)))
    .sort((a, b) => ALERT_ORDER.indexOf(a.level) - ALERT_ORDER.indexOf(b.level));
}

function marginSentence(headroom: number): string {
  return headroom >= 0
    ? `Demand is ${mw(headroom)} below forecast capacity`
    : `Demand is ${mw(headroom)} above forecast capacity`;
}

function alertSentence(a: Alert): string {
  return a.end ? `${a.label} in effect until ${formatPacificTime(a.end)}.` : `${a.label} in effect.`;
}

export function getStatus(day: GridDay, alerts: Alert[], now: string): Status {
  const nowMs = Date.parse(now);
  const active = activeAt(alerts, now);
  const top = active[0];

  // Latest interval with actual demand, at or before now.
  let current: Interval | undefined;
  for (const iv of day.intervals) {
    if (Date.parse(iv.t) > nowMs) break;
    if (iv.demand !== null) current = iv;
  }

  const minutesBehind = current ? Math.round((nowMs - Date.parse(current.t)) / 60_000) : Infinity;
  const dataDelayed = minutesBehind > STALE_AFTER_MINUTES;

  const headroom =
    current && current.raCapacity !== null && current.demand !== null ? current.raCapacity - current.demand : null;
  const reserve = current?.reserveRequirement ?? null;

  // Smallest forecast margin for the rest of the day.
  let tightest: { t: string; margin: number; reserve: number } | null = null;
  for (const iv of day.intervals) {
    if (Date.parse(iv.t) <= nowMs) continue;
    const forecast = iv.demandForecastHA ?? iv.demandForecastDA;
    if (iv.raCapacity === null || forecast === null || iv.reserveRequirement === null) continue;
    const margin = iv.raCapacity - forecast;
    if (!tightest || margin - iv.reserveRequirement < tightest.margin - tightest.reserve) {
      tightest = { t: iv.t, margin, reserve: iv.reserveRequirement };
    }
  }

  // Forecast peak for the rest of the day, for the normal-day sentence.
  let peak: { t: string; mw: number } | null = null;
  for (const iv of day.intervals) {
    if (Date.parse(iv.t) <= nowMs) continue;
    const f = iv.demandForecastHA ?? iv.demandForecastDA;
    if (f !== null && (!peak || f > peak.mw)) peak = { t: iv.t, mw: f };
  }

  const base = {
    asOf: current?.t ?? null,
    headroom,
    reserveRequirement: reserve,
    tightestAt: tightest?.t ?? null,
    activeAlerts: active,
    dataDelayed,
  };

  const marginTail = headroom !== null ? ` ${marginSentence(headroom)}.` : "";

  if (top && EMERGENCY_LEVELS.includes(top.level)) {
    return { ...base, level: "emergency", reason: alertSentence(top) + marginTail };
  }
  if (top && TIGHT_LEVELS.includes(top.level)) {
    return { ...base, level: "tight", reason: alertSentence(top) + marginTail };
  }

  if (dataDelayed) {
    const reason = current
      ? `CAISO data is ${minutesBehind} minutes behind. Last update ${formatPacificTime(current.t)}.`
      : "No demand data from CAISO yet today.";
    return { ...base, level: "delayed", reason };
  }

  if (headroom === null) {
    return { ...base, level: "normal", reason: "No capacity forecast for this day, so status comes from CAISO alerts only." };
  }

  if (reserve !== null && headroom < reserve) {
    return {
      ...base,
      level: "tight",
      reason: `${marginSentence(headroom)}, less than the ${mw(reserve)} reserve requirement.`,
    };
  }

  if (tightest && tightest.margin < tightest.reserve) {
    return {
      ...base,
      level: "tight",
      reason: `The margin is forecast to fall to ${mw(tightest.margin)} at ${formatPacificTime(tightest.t)}, less than the ${mw(tightest.reserve)} reserve requirement.`,
    };
  }

  const peakTail = peak ? `, with a forecast peak of ${mw(peak.mw)} at ${formatPacificTime(peak.t)}` : "";
  return { ...base, level: "normal", reason: `${marginSentence(headroom)}${peakTail}.` };
}
