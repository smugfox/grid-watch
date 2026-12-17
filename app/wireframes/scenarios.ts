import "server-only";
import type { View } from "@/components/view";
import { getReplayDay } from "@/lib/grid/replay-store";
import { viewAt, type StoredDay } from "@/lib/grid/view-at";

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

/** A scenario's stored day and the view at its moment. `null` while loading. */
export async function loadScenario(s: Scenario): Promise<{ view: View; stored: StoredDay } | null> {
  if (!s.date || !s.now) return null;
  const full = await getReplayDay(s.date);
  if (!full) throw new Error(`No stored day ${s.date}`);
  const stored = { day: full.day, alerts: full.alerts };
  return { stored, view: viewAt(stored, s.now, s.mode, { lateBy: s.lateBy, failed: s.failed }) };
}
