/**
 * Grid status: normal, tight, emergency or delayed, always with a
 * one-sentence reason. Pure function: the same inputs give the same answer,
 * live or in replay. Rules and their calibration: docs/data-notes.md.
 *
 * - Emergency: an EEA 1, 2 or 3 is in effect.
 * - Tight: a Flex Alert, EEA Watch or RMO is in effect, or the margin
 *   (CAISO's RA capacity forecast minus demand) is below the reserve
 *   requirement now, or is forecast to drop below it within 2 hours.
 *   A shortfall forecast further out keeps the level normal but is named
 *   in the reason, so mornings stay calm without hiding the evening risk.
 * - Delayed: no demand data, or the latest reading is over 20 minutes old.
 *   Alerts still escalate a delayed status.
 * - Normal: none of the above.
 */
import { EMERGENCY_LEVELS, TIGHT_LEVELS, type Alert, type GridDay, type Interval } from "./grid/types";

export type StatusLevel = "normal" | "tight" | "emergency" | "delayed";

export type Status = {
  level: StatusLevel;
  /** One or two plain sentences. Never empty. Always `reasonParts` joined. */
  reason: string;
  /**
   * The reason in parts, so the UI can show the cause on its own.
   * `cause`: why the level is what it is (an alert, a shortfall, late data).
   * `detail`: the numbers behind it, when an alert is the cause.
   * `late`: set when an alert holds the level but the data is late.
   */
  reasonParts: { cause: string; detail: string | null; late: string | null };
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

/** Minutes after a reading's time before data counts as late. Readings arrive about 5 to 12 minutes old, and our cache adds up to 5. See docs/data-notes.md. */
export const STALE_AFTER_MINUTES = 20;
/** How far ahead a forecast shortfall turns the level to tight. */
export const LOOKAHEAD_MINUTES = 120;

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
/** EEA steps in order. A higher one replaces the lower ones and the watch. */
const EEA_STEPS = ["eea_watch", "eea_1", "eea_2", "eea_3"];

/** Alerts in effect at `now`, most severe first, without EEA steps a higher one has replaced. */
function activeAt(alerts: Alert[], now: string): Alert[] {
  const t = Date.parse(now);
  const active = alerts.filter((a) => Date.parse(a.start) <= t && (a.end === null || t < Date.parse(a.end)));
  const highestStep = Math.max(-1, ...active.map((a) => EEA_STEPS.indexOf(a.level)));
  return active
    .filter((a) => !EEA_STEPS.includes(a.level) || EEA_STEPS.indexOf(a.level) === highestStep)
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

  // Forecast margin for the rest of the day: the first shortfall and the deepest point.
  type Point = { t: string; margin: number; reserve: number };
  let tightest: Point | null = null;
  let firstShort: Point | null = null;
  for (const iv of day.intervals) {
    if (Date.parse(iv.t) <= nowMs) continue;
    const forecast = iv.demandForecastHA ?? iv.demandForecastDA;
    if (iv.raCapacity === null || forecast === null || iv.reserveRequirement === null) continue;
    const point = { t: iv.t, margin: iv.raCapacity - forecast, reserve: iv.reserveRequirement };
    if (!tightest || point.margin - point.reserve < tightest.margin - tightest.reserve) tightest = point;
    if (!firstShort && point.margin < point.reserve) firstShort = point;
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

  const result = (level: StatusLevel, cause: string, detail: string | null = null, late: string | null = null): Status => ({
    ...base,
    level,
    reason: [cause, detail, late].filter((x) => x !== null).join(" "),
    reasonParts: { cause, detail, late },
  });
  const shortfallSentence = (p: { t: string; margin: number; reserve: number }) =>
    `The margin is forecast to fall to ${mw(p.margin)} at ${formatPacificTime(p.t)}, less than the ${mw(p.reserve)} reserve requirement.`;

  if (top && (EMERGENCY_LEVELS.includes(top.level) || TIGHT_LEVELS.includes(top.level))) {
    // An alert sets the level. The second sentence is the most useful number: a shortfall now,
    // then one forecast later today, then the plain margin.
    let detail: string | null = null;
    if (headroom !== null && reserve !== null && headroom < reserve) {
      detail = `${marginSentence(headroom)}, less than the ${mw(reserve)} reserve requirement.`;
    } else if (firstShort) {
      detail = shortfallSentence(firstShort);
    } else if (headroom !== null) {
      detail = `${marginSentence(headroom)}.`;
    }
    const late = !dataDelayed ? null : current ? `Data is ${minutesBehind} minutes late.` : "No demand data from CAISO yet today.";
    return result(EMERGENCY_LEVELS.includes(top.level) ? "emergency" : "tight", alertSentence(top), detail, late);
  }

  if (dataDelayed) {
    return result(
      "delayed",
      current
        ? `CAISO data is ${minutesBehind} minutes behind. Last update ${formatPacificTime(current.t)}.`
        : "No demand data from CAISO yet today.",
    );
  }

  if (headroom === null) {
    return result("normal", "No capacity forecast for this day, so status comes from CAISO alerts only.");
  }

  if (reserve !== null && headroom < reserve) {
    return result("tight", `${marginSentence(headroom)}, less than the ${mw(reserve)} reserve requirement.`);
  }

  if (firstShort && Date.parse(firstShort.t) - nowMs <= LOOKAHEAD_MINUTES * 60_000) {
    return result("tight", shortfallSentence(firstShort));
  }

  if (firstShort) {
    // Shortfall forecast, but more than LOOKAHEAD_MINUTES away: stay normal, say what's coming.
    return result(
      "normal",
      `${marginSentence(headroom)}, but the margin is forecast to fall below reserves at ${formatPacificTime(firstShort.t)}.`,
    );
  }

  const peakTail = peak ? `, with a forecast peak of ${mw(peak.mw)} at ${formatPacificTime(peak.t)}` : "";
  return result("normal", `${marginSentence(headroom)}${peakTail}.`);
}
