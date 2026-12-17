import type { Interval } from "@/lib/grid/types";

export type Ramp = { from: string; to: string; rise: number; forecast: boolean };

const WINDOW_MS = 3 * 60 * 60_000;
const hour = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", hourCycle: "h23" });

/**
 * The evening ramp: the steepest 3-hour rise in net demand that starts at 3 pm
 * PT or later. Measured up to `asOf`, forecast after. Null if no such window
 * is known yet (2020 days have no net demand forecast).
 */
export function eveningRamp(intervals: Interval[], asOf: string): Ramp | null {
  const cutoff = Date.parse(asOf);
  const net = new Map<number, number>();
  for (const iv of intervals) {
    const t = Date.parse(iv.t);
    const v = t <= cutoff ? iv.netDemand : iv.netDemandForecast;
    if (v !== null) net.set(t, v);
  }
  let best: Ramp | null = null;
  for (const iv of intervals) {
    if (Number(hour.format(new Date(iv.t))) < 15) continue;
    const start = Date.parse(iv.t);
    const a = net.get(start);
    const b = net.get(start + WINDOW_MS);
    if (a === undefined || b === undefined) continue;
    if (b - a > (best?.rise ?? 0)) {
      const end = start + WINDOW_MS;
      best = { from: iv.t, to: new Date(end).toISOString(), rise: b - a, forecast: end > cutoff };
    }
  }
  return best;
}
