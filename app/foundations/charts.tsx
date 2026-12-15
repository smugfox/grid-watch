import type { Fuel, GridDay, Interval } from "@/lib/grid/types";

/** Reference drawings of the chart tokens on real days. Not the console's charts. */

const W = 500;
const H = 220;
/** Left gutter for MW labels, so lines never cross them. */
const GUTTER = 88;
/** Drawn near 1:1. Narrow screens scroll sideways so labels stay at 13px. */
const SVG_CLASS = "block w-full min-w-[596px]";

type Series = (iv: Interval) => number | null;

/** An SVG path that breaks at nulls instead of bridging them. */
function linePath(intervals: Interval[], get: Series, x: (i: number) => number, y: (v: number) => number, from = 0) {
  let d = "";
  let pen = false;
  intervals.forEach((iv, i) => {
    const v = i < from ? null : get(iv);
    if (v === null) {
      pen = false;
      return;
    }
    d += `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
    pen = true;
  });
  return d;
}

export function CurvesSpecimen({ day, now, onRed }: { day: GridDay; now: string; onRed: boolean }) {
  const iv = day.intervals;
  const top = 60_000;
  const bottom = 15_000;
  const x = (i: number) => (i / (iv.length - 1)) * W;
  const y = (v: number) => ((top - v) / (top - bottom)) * H;
  const n = Math.max(0, iv.findIndex((i) => Date.parse(i.t) === Date.parse(now)));
  const until = (get: Series): Series => (i) => (Date.parse(i.t) <= Date.parse(now) ? get(i) : null);
  const color = (token: string) => (onRed ? "var(--color-on-emergency)" : `var(--color-chart-${token})`);

  const known = iv.flatMap((v, i) =>
    v.raCapacity !== null && v.reserveRequirement !== null ? [{ i, cap: v.raCapacity, res: v.reserveRequirement }] : [],
  );
  const band =
    known.map((k, j) => `${j ? "L" : "M"}${x(k.i).toFixed(1)} ${y(k.cap).toFixed(1)}`).join("") +
    known
      .toReversed()
      .map((k) => `L${x(k.i).toFixed(1)} ${y(k.cap - k.res).toFixed(1)}`)
      .join("") +
    "Z";
  const demandNow = iv[n].demand;

  return (
    <svg
      viewBox={`${-GUTTER} -8 ${W + GUTTER + 8} ${H + 32}`}
      className={SVG_CLASS}
      role="img"
      aria-label="Demand, net demand, forecast capacity and the reserve band across one day"
      fill="none"
    >
      {[20_000, 30_000, 40_000, 50_000, 60_000].map((v) => (
        <g key={v}>
          <path d={`M0 ${y(v)}H${W}`} stroke={onRed ? "var(--color-chart-reserve-on-emergency)" : "var(--color-line)"} />
          <text x={-8} y={y(v) + 4} textAnchor="end" className="text-axis" fill="currentColor">
            {v.toLocaleString("en-US")}
            {v === top && " MW"}
          </text>
        </g>
      ))}
      <path d={band} fill={onRed ? "var(--color-chart-reserve-on-emergency)" : "var(--color-chart-reserve)"} />
      <path
        d={linePath(iv, (i) => i.raCapacity, x, y)}
        stroke={color("capacity")}
        style={{ strokeWidth: "var(--stroke-width-capacity)" }}
      />
      <path
        d={linePath(iv, until((i) => i.netDemand), x, y)}
        stroke={color("net-demand")}
        style={{ strokeWidth: "var(--stroke-width-net-demand)" }}
      />
      <path
        d={linePath(iv, (i) => i.netDemandForecast, x, y, n)}
        stroke={color("net-demand")}
        style={{ strokeWidth: "var(--stroke-width-forecast)", strokeDasharray: onRed ? "var(--dash-net-demand-on-emergency)" : "var(--dash-forecast)" }}
        strokeLinecap={onRed ? "round" : "butt"}
      />
      <path
        d={linePath(iv, until((i) => i.demand), x, y)}
        stroke={color("demand")}
        style={{ strokeWidth: "var(--stroke-width-demand)" }}
      />
      <path
        d={linePath(iv, (i) => i.demandForecastHA ?? i.demandForecastDA, x, y, n)}
        stroke={color("demand")}
        style={{ strokeWidth: "var(--stroke-width-forecast)", strokeDasharray: "var(--dash-forecast)" }}
      />
      <path d={`M${x(n)} 0V${H}`} stroke="currentColor" />
      {demandNow !== null && <circle cx={x(n)} cy={y(demandNow)} r={6} fill="currentColor" />}
      <g className="text-axis" fill="currentColor">
        <text x={0} y={H + 18}>
          PT
        </text>
        {["6 am", "noon", "6 pm"].map((label, i) => (
          <text key={label} x={(W * (i + 1)) / 4} y={H + 18} textAnchor="middle">
            {label}
          </text>
        ))}
      </g>
    </svg>
  );
}

export function FuelStackSpecimen({ day, fuels }: { day: GridDay; fuels: { key: Fuel; color: string }[] }) {
  const iv = day.intervals;
  const top = 55_000;
  const bottom = -12_000;
  const x = (i: number) => (i / (iv.length - 1)) * W;
  const y = (v: number) => ((top - v) / (top - bottom)) * H;
  // Positive values stack up from zero, negative values stack down from zero.
  const area = (index: number, sign: 1 | -1) => {
    const part = (i: Interval, key: Fuel) => sign * Math.max(0, sign * (i.fuel[key] ?? 0));
    const base = iv.map((i) => fuels.slice(0, index).reduce((sum, f) => sum + part(i, f.key), 0));
    const edge = iv.map((i, j) => base[j] + part(i, fuels[index].key));
    const points = [...base.map((v, i) => [x(i), y(v)]), ...edge.map((v, i) => [x(i), y(v)]).reverse()];
    return `M${points.map((p) => p.map((c) => c.toFixed(1)).join(" ")).join("L")}Z`;
  };
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={SVG_CLASS}
      role="img"
      aria-label="Supply by fuel across one day, with charging and exports below zero"
    >
      {fuels.map((f, i) => (
        <g key={f.key} fill={f.color} stroke="var(--color-page)">
          <path d={area(i, 1)} />
          <path d={area(i, -1)} />
        </g>
      ))}
      <path d={`M0 ${y(0)}H${W}`} stroke="var(--color-ink)" style={{ strokeWidth: "var(--stroke-width-capacity)" }} />
    </svg>
  );
}
