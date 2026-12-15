import "server-only";
import type { Moment, View } from "@/components/view";
import { mw } from "@/components/format";
import { getReplayDay } from "@/lib/grid/replay-store";
import type { Alert, Fuel, GridDay, Interval } from "@/lib/grid/types";
import { getStatus } from "@/lib/status";

/**
 * Real stored days at the moments the wireframes cover. Live is simulated from
 * a stored day, as are late data and the failed report. Each note says so.
 */
export type Scenario = {
  id: string;
  name: string;
  note: string;
  mode: "live" | "replay";
  /** One of the six states each section is drawn in. */
  isState: boolean;
  date?: string;
  now?: string;
  lateBy?: number;
  failed?: "co2";
};

export const SCENARIOS: Scenario[] = [
  { id: "normal", name: "Normal", note: "Jul 23, 2025, 3:00 pm PT, shown as live.", mode: "live", isState: true, date: "2025-07-23", now: "2025-07-23T22:00:00.000Z" },
  { id: "tight", name: "Tight", note: "Sep 1, 2022, 5:00 pm PT, shown as live.", mode: "live", isState: true, date: "2022-09-01", now: "2022-09-02T00:00:00.000Z" },
  { id: "emergency", name: "Emergency", note: "Sep 6, 2022, 5:30 pm PT, in replay.", mode: "replay", isState: true, date: "2022-09-06", now: "2022-09-07T00:30:00.000Z" },
  { id: "emergency-live", name: "Emergency, live", note: "The same moment shown as live, to compare with replay.", mode: "live", isState: false, date: "2022-09-06", now: "2022-09-07T00:30:00.000Z" },
  { id: "delayed", name: "Delayed", note: "Jul 23, 2025, shown as live. Simulated: data 25 minutes late and the emissions report missing.", mode: "live", isState: true, date: "2025-07-23", now: "2025-07-23T22:00:00.000Z", lateBy: 25, failed: "co2" },
  { id: "no-capacity", name: "Emergency, no capacity data", note: "Aug 14, 2020, 7:00 pm PT, in replay. 2020 has no capacity forecast.", mode: "replay", isState: true, date: "2020-08-14", now: "2020-08-15T02:00:00.000Z" },
  { id: "loading", name: "Loading", note: "Before the first response.", mode: "live", isState: true },
];

export async function loadView(s: Scenario): Promise<{ view: View | null; label: string }> {
  if (!s.date || !s.now) return { view: null, label: "" };
  const stored = await getReplayDay(s.date);
  if (!stored) throw new Error(`No stored day ${s.date}`);
  const now = s.now;
  const cutoff = Date.parse(now) - (s.lateBy ?? 0) * 60_000;
  const day: GridDay = {
    ...stored.day,
    missingReports: s.failed ? [...stored.day.missingReports, s.failed] : stored.day.missingReports,
    intervals: stored.day.intervals.map((iv) => {
      const known = Date.parse(iv.t) <= cutoff ? iv : hideActuals(iv);
      return s.failed ? { ...known, co2: allNull(known.co2), co2Total: null } : known;
    }),
  };
  const started = (a: Alert) => Date.parse(a.start) <= Date.parse(now);
  const alerts = stored.alerts.filter(started);
  const status = getStatus(day, alerts, now);
  // Active first, most severe first, then any that have ended.
  const ended = alerts.filter((a) => !status.activeAlerts.includes(a));
  return {
    label: stored.label,
    view: {
      mode: s.mode,
      day,
      now,
      status,
      alerts: [...status.activeAlerts, ...ended],
      moments: momentsSoFar(day, alerts, now),
    },
  };
}

const allNull = <K extends string>(r: Record<K, number | null>) =>
  Object.fromEntries(Object.keys(r).map((k) => [k, null])) as Record<K, null>;

const hideActuals = (iv: Interval): Interval => ({
  ...iv,
  demand: null,
  netDemand: null,
  demandResponse: null,
  fuel: allNull(iv.fuel),
  co2: allNull(iv.co2),
  co2Total: null,
});

/** Stand-in until the build session answers question 4 in docs/design/questions.md. */
function momentsSoFar(day: GridDay, alerts: Alert[], now: string): Moment[] {
  const iv = day.intervals.filter((i) => i.demand !== null);
  if (iv.length === 0) return [];
  const moments: Moment[] = [];
  // Extremes of the whole day so far. Skipped if set before 8 am (left over from the night
  // before, so not news) or if the latest reading is still setting it.
  const morning = Date.parse(day.intervals[0].t) + 8 * 60 * 60_000;
  const extreme = (text: string, sign: 1 | -1, get: (i: Interval) => number | null) => {
    const score = (i: Interval) => sign * (get(i) ?? -sign * Infinity);
    const best = iv.reduce((a, b) => (score(b) > score(a) ? b : a));
    const v = get(best);
    if (v !== null && best !== iv.at(-1) && Date.parse(best.t) >= morning) moments.push({ t: best.t, text, value: mw(v) });
  };
  const fuel = (key: Fuel) => (i: Interval) => i.fuel[key];
  extreme("Highest demand so far", 1, (i) => i.demand);
  extreme("Lowest net demand so far", -1, (i) => i.netDemand);
  extreme("Highest net demand so far", 1, (i) => i.netDemand);
  extreme("Highest solar so far", 1, fuel("solar"));

  const over = iv.find((i) => i.raCapacity !== null && i.demand !== null && i.demand > i.raCapacity);
  if (over) moments.push({ t: over.t, text: "Demand passed forecast capacity", value: mw(over.demand ?? 0) });
  const response = iv.find((i) => i.demandResponse !== null && i.demandResponse > 0);
  if (response) moments.push({ t: response.t, text: "Demand response turned on" });

  let level = getStatus(day, alerts, iv[0].t).level;
  for (const i of iv) {
    const next = getStatus(day, alerts, i.t).level;
    if (next !== level) moments.push({ t: i.t, text: `Status changed from ${level} to ${next}` });
    level = next;
  }
  const dayStart = Date.parse(day.intervals[0].t);
  for (const a of alerts) {
    if (Date.parse(a.start) >= dayStart) moments.push({ t: a.start, text: `${a.label} started`, alert: true });
    if (a.end && Date.parse(a.end) <= Date.parse(now)) moments.push({ t: a.end, text: `${a.label} ended`, alert: true });
  }
  return moments.sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
}
