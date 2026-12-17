import { time } from "../format";
import type { View } from "../view";

/** The fullest moment of the day of the last EEA 3: 48,334 of 46,012 MW at 6:05 pm PT, from data/replay/2022-09-06.json. */
const REFERENCE = { date: "2022-09-06", name: "Sep 6, 2022 emergency", share: 48_334 / 46_012 };

/** The container is drawn at this share of the width, so there is room to overflow it. */
const FULL = 92;

/** Gives the big number a scale: how full the grid is now, at its fullest later, and in a real emergency. */
export function Fullness({ view }: { view: View }) {
  const { status, day, mode } = view;
  const current = day.intervals.find((iv) => iv.t === status.asOf);
  if (!current || current.demand === null || !current.raCapacity) return null;
  const later = fullestAhead(view);
  const rows: { name: string; share: number | null }[] = [
    { name: mode === "live" && !status.dataDelayed ? "Now" : `At ${time(current.t)}`, share: current.demand / current.raCapacity },
    // The row stays when the day runs out of forecasts, so the page doesn't jump.
    later ? { name: `Fullest later, ${time(later.t)}`, share: later.share } : { name: "Fullest later", share: null },
  ];
  // On the day itself, this would give away what is coming.
  if (day.date !== REFERENCE.date) rows.push(REFERENCE);

  return (
    <div className="mt-4">
      <h2 className="font-strong">How full is the grid?</h2>
      <p className="text-small text-pretty">Power in use, out of what CAISO expects to have. At 100%, none is left to spare.</p>
      <dl className="mt-2 flex flex-col gap-3">
        {rows.map((r) => (
          <div key={r.name}>
            <div className="flex justify-between gap-x-4 text-small" style={{ width: `${FULL}%` }}>
              <dt>{r.name}</dt>
              <dd className="font-strong whitespace-nowrap">
                {r.share === null ? "No forecast left" : `${Math.round(r.share * 100)}% full`}
              </dd>
            </div>
            <div className="relative mt-1 h-4" aria-hidden="true">
              <div className="absolute inset-y-0 left-0 border border-current" style={{ width: `${FULL}%` }} />
              <div
                className="absolute inset-y-0 left-0 bg-current"
                style={{ width: `${Math.min(100, (r.share ?? 0) * FULL)}%` }}
              />
              {/* Where full is. Cut through the fill when it overflows. */}
              {r.share !== null && r.share > 1 && (
                <div className="absolute inset-y-0 w-[2px] bg-page" style={{ left: `${FULL}%` }} />
              )}
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The fullest forecast moment after `now`. */
function fullestAhead({ day, now }: View): { t: string; share: number } | null {
  let top: { t: string; share: number } | null = null;
  for (const iv of day.intervals) {
    const demand = iv.demandForecastHA ?? iv.demandForecastDA;
    if (Date.parse(iv.t) <= Date.parse(now) || !iv.raCapacity || demand === null) continue;
    const share = demand / iv.raCapacity;
    if (!top || share > top.share) top = { t: iv.t, share };
  }
  return top;
}
