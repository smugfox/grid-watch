import type { Fuel, Interval } from "@/lib/grid/types";
import { bandPath, makeScale, Plot, PlotLabel } from "../chart/plot";
import { num, share, time } from "../format";
import { fuelColor, FUELS, fuelWord } from "../fuels";
import { LoadingBlock, NoData, Section } from "../section";
import type { View } from "../view";

const HEIGHT = "h-[260px] desktop:h-[388px]";

const HELP =
  "Where the power comes from. A thicker band means more power. Below zero, batteries are charging or power is being sent to other grids.";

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

  const sum = (i: Interval, sign: 1 | -1, upTo = FUELS.length) => stackOf(i)[sign][upTo];
  const s = makeScale(view.day.intervals, [0, ...iv.map((i) => sum(i, 1)), ...iv.map((i) => -sum(i, -1))]);
  const total = sum(latest, 1);
  const rows = FUELS.toReversed().map((f) => ({ ...f, value: latest.fuel[f.key] }));
  const largest = rows.toSorted((a, b) => Math.abs(b.value ?? 0) - Math.abs(a.value ?? 0)).slice(0, 5);

  // Name a band where it is thickest, if it is thick enough to hold the text.
  const inner = iv.filter((i) => s.at(i) > 14 && s.at(i) < s.at(latest) - 14);
  const names = FUELS.flatMap((f, n) => {
    if (inner.length === 0) return [];
    const widest = inner.reduce((a, b) => (part(b, f.key, 1) > part(a, f.key, 1) ? b : a));
    const size = part(widest, f.key, 1);
    if ((size / (s.hi - s.lo)) * 260 < 26) return [];
    return [{ ...f, x: s.x(widest.t), y: s.y(sum(widest, 1, n) + size / 2) }];
  });

  return (
    <Section
      title="Supply mix"
      help={HELP}
      source={`Source: CAISO Today's Outlook, ${time(latest.t)}. Shares are of supply above zero.`}
    >
      <div className="@container">
      <div className="grid gap-6 @min-[800px]:grid-cols-8">
      <div className="min-w-0 @min-[800px]:col-span-5">
      <Plot
        scale={s}
        unit="MW"
        now={latest.t}
        className={HEIGHT}
        label="Supply by fuel across the day. The list has the current values."
        labels={names.map((f) => (
          <PlotLabel key={f.key} x={f.x} y={f.y} place="middle" className="bg-page px-1 text-ink">
            {f.name}
          </PlotLabel>
        ))}
      >
        {FUELS.map((f, n) =>
          // Most fuels never go below zero, so most of the lower half has nothing to draw.
          ([1, -1] as const).filter((sign) => iv.some((i) => part(i, f.key, sign) > 0)).map((sign) => (
            <path
              key={f.key + sign}
              fill={fuelColor(f.token)}
              stroke="var(--color-page)"
              d={bandPath(
                iv,
                (i) => [sign * sum(i, sign, n), sign * sum(i, sign, n + 1)],
                s,
              )}
            />
          )),
        )}
        <path
          d={`M0 ${s.y(0) * 10}H1000`}
          stroke="currentColor"
          style={{ strokeWidth: "var(--stroke-width-capacity)" }}
        />
      </Plot>
      </div>
      <div className="hidden tablet:block @min-[800px]:col-span-3">
        <FuelList rows={rows} total={total} />
      </div>
      <div className="tablet:hidden">
        <FuelList rows={largest} total={total} />
        <details>
          <summary className="flex h-target items-center font-strong underline">Show all 13</summary>
          <FuelList rows={rows} total={total} />
        </details>
      </div>
      </div>
      </div>
    </Section>
  );
}

type Row = { key: Fuel; token: string; name: string; value: number | null };

function FuelList({ rows, total }: { rows: Row[]; total: number }) {
  return (
    <table className="w-full text-left">
      <thead>
        <tr className="h-row text-small">
          <th scope="col">Fuel</th>
          <th scope="col" className="text-right">
            MW
          </th>
          <th scope="col" className="text-right">
            Share
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const word = r.value !== null ? fuelWord(r.key, r.value) : null;
          return (
            <tr key={r.key} className="h-row border-t border-line">
              <th scope="row" className="font-regular">
                <span className="flex items-center gap-2">
                  <span className="size-4 shrink-0" style={{ background: fuelColor(r.token) }} />
                  {r.name}
                </span>
              </th>
              <td className="whitespace-nowrap text-right">
                {word && `${word}, `}
                {r.value === null ? "No data" : num(r.value)}
              </td>
              <td className="whitespace-nowrap pl-4 text-right">{r.value !== null && r.value >= 0 ? share(r.value, total) : ""}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
