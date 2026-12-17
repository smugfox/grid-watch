import type { Moment, Stretch, View } from "@/components/view";
import { alertMeaning } from "@/components/alerts";
import { mw } from "@/components/format";
import type { Alert, Fuel, GridDay, Interval } from "@/lib/grid/types";
import { getStatus } from "@/lib/status";

export type StoredDay = { day: GridDay; alerts: Alert[] };

/** A stored day as it looked at `now`: later readings and alerts are hidden. Runs on the server and in the browser. */
export function viewAt(
  stored: StoredDay,
  now: string,
  mode: View["mode"],
  { lateBy = 0, failed }: { lateBy?: number; failed?: "co2" } = {},
): View {
  const cutoff = Date.parse(now) - lateBy * 60_000;
  const day: GridDay = {
    ...stored.day,
    missingReports: failed ? [...stored.day.missingReports, failed] : stored.day.missingReports,
    intervals: stored.day.intervals.map((iv) => {
      const known = Date.parse(iv.t) <= cutoff ? iv : hideActuals(iv);
      return failed ? { ...known, co2: allNull(known.co2), co2Total: null } : known;
    }),
  };
  const alerts = stored.alerts.filter((a) => Date.parse(a.start) <= Date.parse(now));
  const status = getStatus(day, alerts, now);
  // Active first, most severe first, then any that have ended.
  const ended = alerts.filter((a) => !status.activeAlerts.includes(a));
  return {
    mode,
    day,
    now,
    status,
    alerts: [...status.activeAlerts, ...ended],
    alertsInDay: mode === "replay" ? stored.alerts.length : alerts.length,
    longestReasons: mode === "replay" ? wholeDay(stored).longestReasons : undefined,
    moments: momentsSoFar(day, alerts, now, wholeDay(stored).changes),
  };
}

type WholeDay = { changes: Moment[]; stretches: Stretch[]; longestReasons: string[] };
const wholeDays = new WeakMap<StoredDay, WholeDay>();

/** Worked out once per day, so moving the slider stays quick. */
export function wholeDay(stored: StoredDay): WholeDay {
  const cached = wholeDays.get(stored);
  if (cached) return cached;
  const changes: Moment[] = [];
  const stretches: Stretch[] = [];
  const longest = new Map<string, string>();
  let level: string | null = null;
  for (const i of stored.day.intervals) {
    if (i.demand === null) continue;
    const { level: next, reason } = getStatus(stored.day, stored.alerts, i.t);
    if (reason.length > (longest.get(next)?.length ?? 0)) longest.set(next, reason);
    if (level !== null && next !== level) changes.push({ t: i.t, text: "Level changed to", level: next });
    const last = stretches.at(-1);
    const to = new Date(Date.parse(i.t) + 5 * 60_000).toISOString();
    if (last?.level === next) last.to = to;
    else stretches.push({ from: i.t, to, level: next });
    level = next;
  }
  const result = { changes, stretches, longestReasons: [...longest.values()] };
  wholeDays.set(stored, result);
  return result;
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
function momentsSoFar(day: GridDay, alerts: Alert[], now: string, changes: Moment[]): Moment[] {
  const iv = day.intervals.filter((i) => i.demand !== null);
  if (iv.length === 0) return [];
  const moments: Moment[] = [];
  // Extremes of the whole day so far. Skipped if set before 8 am (left over from the night
  // before, so not news) or if the latest reading is still setting it.
  const morning = Date.parse(day.intervals[0].t) + 8 * 60 * 60_000;
  const extreme = (text: string, sign: 1 | -1, get: (i: Interval) => number | null, note?: string) => {
    const score = (i: Interval) => sign * (get(i) ?? -sign * Infinity);
    const best = iv.reduce((a, b) => (score(b) > score(a) ? b : a));
    const v = get(best);
    if (v !== null && best !== iv.at(-1) && Date.parse(best.t) >= morning) moments.push({ t: best.t, text, value: mw(v), note });
  };
  const fuel = (key: Fuel) => (i: Interval) => i.fuel[key];
  extreme("Highest demand so far", 1, (i) => i.demand);
  extreme("Lowest net demand so far", -1, (i) => i.netDemand, "The least left after solar and wind");
  extreme("Highest net demand so far", 1, (i) => i.netDemand, "The most left after solar and wind");
  extreme("Highest solar so far", 1, fuel("solar"));

  const over = iv.find((i) => i.raCapacity !== null && i.demand !== null && i.demand > i.raCapacity);
  if (over) moments.push({ t: over.t, text: "Demand passed forecast capacity", value: mw(over.demand ?? 0), note: "More power in use than CAISO expected to have" });
  const response = iv.find((i) => i.demandResponse !== null && i.demandResponse > 0);
  if (response) moments.push({ t: response.t, text: "Demand response turned on", note: "Customers who signed up cut back" });

  const dayStart = Date.parse(day.intervals[0].t);
  for (const a of alerts) {
    if (Date.parse(a.start) >= dayStart) moments.push({ t: a.start, text: `${a.label} started`, alert: true, note: alertMeaning(a) ?? undefined });
    if (a.end && Date.parse(a.end) <= Date.parse(now)) moments.push({ t: a.end, text: `${a.label} ended`, alert: true });
  }
  // Last, so a level change comes first among things that happened together: the log runs newest first.
  moments.push(...changes.filter((m) => Date.parse(m.t) <= Date.parse(iv[iv.length - 1].t)));
  return moments.sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
}
