"use client";

import type { Fuel, Interval } from "@/lib/grid/types";
import { bandPath, makeScale, Plot, PlotLabel, type Scale } from "../chart/plot";
import { share, time } from "../format";
import { fuelColor, FUELS } from "../fuels";
import { Figure, LoadingBlock, NoData, Section } from "../section";
import type { View } from "../view";
import { FuelTable } from "./fuel-table";

const HEIGHT = "h-[260px] desktop:h-[388px]";

const HELP =
  "Where the power comes from. A thicker band means more power. Below zero, power is going out: batteries are charging, or it is sent to other grids.";

const part = (i: Interval, key: Fuel, sign: 1 | -1) => Math.max(0, sign * (i.fuel[key] ?? 0));

/** Where each band starts, in stacking order, with the total last. Above zero, then below. */
type Stack = Record<1 | -1, number[]>;
const stacks = new WeakMap<Interval, Stack>();

/** Added up once per reading. Replay shows the same readings again at every step, and this was most of its work. */
function stackOf(i: Interval): Stack {
  let stack = stacks.get(i);
  if (!stack) {
    stack = { 1: [0], [-1]: [0] };
    for (const f of FUELS) {
      for (const sign of [1, -1] as const) stack[sign].push(stack[sign].at(-1)! + part(i, f.key, sign));
    }
    stacks.set(i, stack);
  }
  return stack;
}

const sum = (i: Interval, sign: 1 | -1, upTo = FUELS.length) => stackOf(i)[sign][upTo];

/** What is meeting demand now, and how that changed across the day. */
export function SupplyMix({ view }: { view: View | null }) {
  if (!view) {
    return (
      <Section title="Supply mix" help={HELP}>
        <LoadingBlock className={HEIGHT} />
      </Section>
    );
  }
  const iv = view.day.intervals.filter((i) => FUELS.some((f) => i.fuel[f.key] !== null));
  const latest = iv.at(-1);
  if (!latest) {
    return (
      <Section title="Supply mix" help={HELP}>
        <NoData className={HEIGHT}>CAISO&apos;s supply report is missing.</NoData>
      </Section>
    );
  }

  // The day-ahead demand forecast is known at midnight. With some room on top for charging and
  // exports, it sets the height of the chart, so the axis rarely changes as the day fills in.
  const expected = Math.max(0, ...view.day.intervals.map((i) => i.demandForecastDA ?? 0)) * 1.12;
  const s = makeScale(view.day.intervals, [-1, expected, ...iv.map((i) => sum(i, 1)), ...iv.map((i) => -sum(i, -1))]);
  const total = sum(latest, 1);
  const largest = FUELS.reduce((a, b) => (part(latest, b.key, 1) > part(latest, a.key, 1) ? b : a));

  return (
    <Section
      title="Supply mix"
      help={HELP}
      source={`Source: CAISO Today's Outlook, ${time(latest.t)}. Shares are of the power coming in.`}
    >
      <Figure value={`${largest.name}, ${share(part(latest, largest.key, 1), total)}`}>
        the largest source of power
      </Figure>
      <div className="@container">
        <div className="grid gap-6 @min-[42rem]:grid-cols-8">
          <div className="min-w-0 @min-[42rem]:col-span-5">
            <Plot
              scale={s}
              unit="MW"
              now={latest.t}
              className={HEIGHT}
              label="Supply by source across the day. The table has the current values."
              sofar={
                FUELS.map((f, n) =>
                  // Most sources never go below zero, so most of the lower half has nothing to draw.
                  ([1, -1] as const)
                    .filter((sign) => iv.some((i) => part(i, f.key, sign) > 0))
                    .map((sign) => (
                      <path
                        key={f.key + sign}
                        fill={fuelColor(f.token)}
                        stroke="var(--color-page)"
                        d={bandPath(iv, (i) => [sign * sum(i, sign, n), sign * sum(i, sign, n + 1)], s)}
                      />
                    )),
                )
              }
              labels={
                <>
                  {/* The zero line, on top of the bands. */}
                  <div
                    className="absolute inset-x-0 -translate-y-1/2 bg-current"
                    style={{ top: `${s.y(0)}%`, height: "var(--stroke-width-capacity)" }}
                  />
                  {bandNames(iv, s).map((f) => (
                    <PlotLabel key={f.key} x={f.x} y={f.y} place="middle" className="bg-page px-1 text-ink">
                      {f.name}
                    </PlotLabel>
                  ))}
                </>
              }
            />
          </div>
          <div className="min-w-0 @min-[42rem]:col-span-3">
            <FuelTable values={latest.fuel} total={total} />
          </div>
        </div>
      </div>
    </Section>
  );
}

/** Half the width of a letter on a phone, in readings. A long name needs a longer stretch of its band. */
const HALF_LETTER = 4;
/** Readings to leave free beside the now line. */
const NOW_GAP = 12;
/** The least height a name needs, in percent of the chart. */
const NAME_HEIGHT = 9;

/**
 * Names go on the bands that can hold them, where they hold them best: the band
 * has to cover the whole name, not only its middle.
 */
function bandNames(iv: Interval[], s: Scale) {
  return FUELS.flatMap((f, n) => {
    const topAt = (i: Interval) => s.y(sum(i, 1, n + 1));
    const bottomAt = (i: Interval) => s.y(sum(i, 1, n));
    let best: { key: Fuel; name: string; x: number; y: number; room: number } | null = null;
    const half = f.name.length * HALF_LETTER;
    for (let m = half; m < iv.length - half - NOW_GAP; m += 6) {
      const spots = [iv[m - half], iv[m - half / 2], iv[m], iv[m + half / 2], iv[m + half]];
      const from = Math.max(...spots.map(topAt));
      const to = Math.min(...spots.map(bottomAt));
      if (to - from > (best?.room ?? NAME_HEIGHT)) {
        best = { key: f.key, name: f.name, x: s.at(iv[m]), y: (from + to) / 2, room: to - from };
      }
    }
    return best ? [best] : [];
  });
}
