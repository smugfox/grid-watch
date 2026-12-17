import { time } from "../format";
import type { Interval } from "@/lib/grid/types";
import type { View } from "../view";

/** The fullest moment of the day of the last EEA 3: 48,334 of 46,012 MW at 6:05 pm PT, from data/replay/2022-09-06.json. */
const REFERENCE = { date: "2022-09-06", name: "Sep 6, 2022 emergency", share: 48_334 / 46_012, level: "emergency" as const };

/** The container is drawn at this share of the width, so there is room to overflow it. */
const FULL = 92;

type Level = "normal" | "tight" | "emergency";

/** The page's own status colors. Normal has none, so it stays black. */
const FILLS: Record<Level, string> = { normal: "bg-ink", tight: "bg-tight", emergency: "bg-emergency" };

/** Gives the big number a scale: how full the grid is now, at its fullest later, and in a real emergency. */
export function Fullness({ view }: { view: View }) {
  const { status, day, mode } = view;
  const current = day.intervals.find((iv) => iv.t === status.asOf);
  if (!current || current.demand === null || !current.raCapacity) return null;
  const later = fullestAhead(view);
  const rows: { name: string; share: number | null; level: Level }[] = [
    {
      name: mode === "live" && !status.dataDelayed ? "Now" : `At ${time(current.t)}`,
      share: current.demand / current.raCapacity,
      level: status.level === "tight" ? "tight" : levelAt(current, current.demand),
    },
    // The row stays when the day runs out of forecasts, so the page doesn't jump.
    later
      ? { name: `Fullest later, ${time(later.t)}`, share: later.share, level: later.level }
      : { name: "Fullest later", share: null, level: "normal" },
  ];
  // On the day itself, this would give away what is coming.
  if (day.date !== REFERENCE.date) rows.push(REFERENCE);

  return (
    <div className="mt-4">
      <h2 className="font-strong">How full is the grid?</h2>
      <p className="text-small text-pretty">
        How much of the available power people are using. At 100%, there&apos;s nothing left to spare.
      </p>
      <dl className="mt-2 flex flex-col gap-3">
        {rows.map((r) => (
          <div key={r.name}>
            <div className="flex justify-between gap-x-4 text-small" style={{ width: `${FULL}%` }}>
              <dt>{r.name}</dt>
              <dd className="font-strong whitespace-nowrap">
                {/* The word, so yellow is never the only sign. The emergency row has it in its name. */}
                {r.level === "tight" && "Tight, "}
                {r.share === null ? "No forecast left" : `${Math.round(r.share * 100)}% full`}
              </dd>
            </div>
            <div className="relative mt-1 h-4" aria-hidden="true">
              <div className="absolute inset-y-0 left-0 border border-ink bg-page" style={{ width: `${FULL}%` }} />
              <div
                className={`absolute inset-y-0 left-0 border border-ink ${FILLS[r.level]}`}
                style={{ width: `${Math.min(100, (r.share ?? 0) * FULL)}%` }}
              />
              {/* Where full is. A white gap, so the part past full stands apart. */}
              {r.share !== null && r.share > 1 && (
                <div className="absolute inset-y-0 w-[3px] bg-page" style={{ left: `${FULL}%` }} />
              )}
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * The margin rule from lib/status.ts: less to spare than the reserves is tight.
 * Never emergency, however full: that takes an alert from CAISO.
 */
function levelAt(iv: Interval, demand: number): Level {
  return iv.raCapacity !== null && iv.raCapacity - demand < (iv.reserveRequirement ?? 0) ? "tight" : "normal";
}

/** The fullest forecast moment after `now`. */
function fullestAhead({ day, now }: View): { t: string; share: number; level: Level } | null {
  let top: { t: string; share: number; level: Level } | null = null;
  for (const iv of day.intervals) {
    const demand = iv.demandForecastHA ?? iv.demandForecastDA;
    if (Date.parse(iv.t) <= Date.parse(now) || !iv.raCapacity || demand === null) continue;
    const share = demand / iv.raCapacity;
    if (!top || share > top.share) top = { t: iv.t, share, level: levelAt(iv, demand) };
  }
  return top;
}
