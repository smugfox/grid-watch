import { mw, time } from "../format";
import type { View } from "../view";

/**
 * The least power to spare on Sep 6, 2022, the day of the last EEA 3:
 * forecast capacity minus demand at 6:05 pm PT, from data/replay/2022-09-06.json.
 */
const REFERENCE = { date: "2022-09-06", name: "Sep 6, 2022 emergency", value: -2322 };

/** Gives the big number a scale: now, the lowest still to come, and a real emergency. */
export function Comparison({ view }: { view: View }) {
  const { status, day, mode } = view;
  if (status.headroom === null) return null;
  const rows: { name: string; value: number | null; note: string }[] = [
    { name: mode === "live" && !status.dataDelayed ? "Now" : "At this time", value: status.headroom, note: "" },
  ];
  const low = lowestAhead(view);
  // The row stays when the day runs out of forecasts, so the page doesn't jump.
  rows.push({ name: "Lowest later", value: low?.value ?? null, note: low ? `, ${time(low.t)}` : "" });
  // On the day itself, this would give away what is coming.
  if (day.date !== REFERENCE.date) rows.push({ ...REFERENCE, note: "" });

  const lo = Math.min(0, ...rows.map((r) => r.value ?? 0));
  const hi = Math.max(0, ...rows.map((r) => r.value ?? 0));
  const at = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;

  return (
    <div className="mt-4">
      <h2 className="font-strong">Power to spare, compared</h2>
      <dl className="mt-1 flex flex-col gap-2">
        {rows.map((r) => (
          <div key={r.name}>
            <div className="flex flex-wrap justify-between gap-x-4 text-small">
              <dt>{r.name}</dt>
              <dd>
                <span className="font-strong">{spareText(r.value)}</span>
                {r.note}
              </dd>
            </div>
            {/* Every bar starts at the same zero line. Less than zero runs left of it. */}
            <div className="relative h-3" aria-hidden="true">
              <div
                className="absolute top-[2px] h-2 bg-current"
                style={{ left: `${at(Math.min(0, r.value ?? 0))}%`, width: `${Math.abs(at(r.value ?? 0) - at(0))}%` }}
              />
              <div className="absolute inset-y-0 border-l border-current" style={{ left: `${at(0)}%` }} />
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
}

function spareText(value: number | null): string {
  if (value === null) return "No forecast left";
  return value >= 0 ? mw(value) : `${mw(-value)} over`;
}

/** The smallest forecast margin after `now`. */
function lowestAhead({ day, now }: View): { t: string; value: number } | null {
  let low: { t: string; value: number } | null = null;
  for (const iv of day.intervals) {
    const demand = iv.demandForecastHA ?? iv.demandForecastDA;
    if (Date.parse(iv.t) <= Date.parse(now) || iv.raCapacity === null || demand === null) continue;
    const value = iv.raCapacity - demand;
    if (!low || value < low.value) low = { t: iv.t, value };
  }
  return low;
}
