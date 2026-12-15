import type { Interval } from "@/lib/grid/types";
import { num, time } from "../format";

/**
 * Shared frame for charts across one Pacific day. Lines are drawn in a
 * stretched 1000 x 1000 SVG with non-scaling strokes, and every label is HTML
 * placed by percent, so text keeps its size at any width without measuring.
 */
export type Scale = { x: (iso: string) => number; y: (v: number) => number; lo: number; hi: number };

const DAY_MS = 24 * 60 * 60_000;

/** `lo` and `hi` snap to whole 10,000s (or `step`). x and y return percent. */
export function makeScale(intervals: Interval[], values: number[], step = 10_000): Scale {
  const start = Date.parse(intervals[0].t);
  const lo = Math.floor(Math.min(...values) / step) * step;
  const hi = Math.ceil(Math.max(...values) / step) * step;
  return {
    x: (iso) => Math.min(100, Math.max(0, ((Date.parse(iso) - start) / DAY_MS) * 100)),
    y: (v) => ((hi - v) / (hi - lo)) * 100,
    lo,
    hi,
  };
}

const P = (n: number) => (n * 10).toFixed(1);

/** A line that breaks at nulls instead of bridging them. */
export function linePath(intervals: Interval[], get: (iv: Interval) => number | null, s: Scale): string {
  let d = "";
  let pen = false;
  for (const iv of intervals) {
    const v = get(iv);
    if (v === null) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${P(s.x(iv.t))} ${P(s.y(v))}`;
    pen = true;
  }
  return d;
}

/** The area between two values. */
export function bandPath(intervals: Interval[], get: (iv: Interval) => [number, number] | null, s: Scale): string {
  const points = intervals.flatMap((iv) => {
    const v = get(iv);
    return v ? [{ x: P(s.x(iv.t)), a: P(s.y(v[0])), b: P(s.y(v[1])) }] : [];
  });
  if (points.length === 0) return "";
  return `M${points.map((p) => `${p.x} ${p.a}`).join("L")}L${points
    .toReversed()
    .map((p) => `${p.x} ${p.b}`)
    .join("L")}Z`;
}

/** Axis labels live in a left gutter this wide. Other rows can line up with it. */
export const GUTTER = "ml-[76px]";

const TICKS = [
  { at: 12.5, label: "3 am", wide: true },
  { at: 25, label: "6 am" },
  { at: 37.5, label: "9 am", wide: true },
  { at: 50, label: "noon" },
  { at: 62.5, label: "3 pm", wide: true },
  { at: 75, label: "6 pm" },
  { at: 87.5, label: "9 pm", wide: true },
];

export function Plot({
  scale,
  unit,
  now,
  nowValue,
  label,
  className,
  onRed = false,
  children,
  labels,
}: {
  scale: Scale;
  unit: string;
  now: string;
  nowValue?: number | null;
  label: string;
  className: string;
  onRed?: boolean;
  children: React.ReactNode;
  labels?: React.ReactNode;
}) {
  const span = scale.hi - scale.lo;
  const step = [1_000, 2_000, 5_000, 10_000, 20_000].find((s) => span / s <= 5) ?? 20_000;
  const ticks: number[] = [];
  for (let v = Math.ceil(scale.lo / step) * step; v <= scale.hi; v += step) ticks.push(v);
  const top = ticks.at(-1);
  const nowX = scale.x(now);

  return (
    <div role="img" aria-label={label} className="@container pt-6 text-axis">
      <div className={`relative ${GUTTER} ${className}`}>
        {ticks.map((v) => (
          <div key={v} className="absolute inset-x-0" style={{ top: `${scale.y(v)}%` }}>
            <div
              className="border-t"
              style={{ borderColor: onRed ? "var(--color-chart-reserve-on-emergency)" : "var(--color-line)" }}
            />
            <span className="absolute right-full -translate-y-1/2 whitespace-nowrap pr-2">
              {num(v)}
              {v === top && unit && ` ${unit}`}
            </span>
          </div>
        ))}
        <svg
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          fill="none"
          className="absolute inset-0 size-full overflow-visible [&_path]:[vector-effect:non-scaling-stroke]"
        >
          {children}
        </svg>
        {labels}
        <div className="absolute inset-y-0 border-l border-current" style={{ left: `${nowX}%` }}>
          <span
            className={`absolute bottom-full whitespace-nowrap pb-1 font-strong ${nowX > 70 ? "right-0 translate-x-2" : "left-0 -translate-x-2"}`}
          >
            {time(now)}
          </span>
        </div>
        {nowValue != null && (
          <span
            className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-round bg-current"
            style={{ left: `${nowX}%`, top: `${scale.y(nowValue)}%` }}
          />
        )}
      </div>
      <div className={`relative mt-2 h-4 ${GUTTER}`}>
        <span className="absolute left-0">PT</span>
        {TICKS.map((t) => (
          <span
            key={t.label}
            className={`absolute -translate-x-1/2 ${t.wide ? "hidden @min-[480px]:block" : ""}`}
            style={{ left: `${t.at}%` }}
          >
            {t.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Text placed on a plot by percent. */
export function PlotLabel({
  x,
  y,
  place = "above",
  align = "center",
  className = "",
  children,
}: {
  x: number;
  y: number;
  place?: "above" | "below" | "middle";
  align?: "left" | "center" | "right";
  className?: string;
  children: React.ReactNode;
}) {
  const ty = { above: "-translate-y-[calc(100%+6px)]", below: "translate-y-[6px]", middle: "-translate-y-1/2" }[place];
  const tx = { left: "", center: "-translate-x-1/2", right: "-translate-x-full" }[align];
  return (
    <span className={`absolute whitespace-nowrap ${ty} ${tx} ${className}`} style={{ left: `${x}%`, top: `${y}%` }}>
      {children}
    </span>
  );
}
