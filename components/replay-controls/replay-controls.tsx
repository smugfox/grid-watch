import type { ReplayDayInfo } from "@/lib/grid/replay";
import { makeScale } from "../chart/plot";
import { time } from "../format";
import type { View } from "../view";

const BOX = "flex h-target items-center border border-ink px-3";
const SPEEDS = ["1x", "5x", "15x", "60x"];

/** Wireframe of the replay transport: day, play, speed, scrubber, and a way back. */
export function ReplayControls({ view, label }: { view: View; label: string }) {
  const x = makeScale(view.day.intervals, [0, 1], 1).x;
  const at = x(view.now);
  return (
    <div className="flex flex-col gap-2 bg-page text-ink desktop:flex-row desktop:items-center desktop:gap-6">
      <div className="flex min-w-0 items-center gap-2">
        <span className={`${BOX} bg-ink font-strong text-page`}>Play</span>
        <span className={`${BOX} min-w-0 grow justify-between gap-2`}>
          <span className="truncate">{label}</span>
          <span aria-hidden="true">v</span>
        </span>
      </div>
      <div className="order-first min-w-0 grow desktop:order-none">
        <div className="relative h-6">
          <div className="absolute inset-x-0 top-1/2 border-t border-ink" />
          {view.alerts.map((a) => (
            <div
              key={a.id}
              className="absolute top-1/2 h-2 -translate-y-1/2 bg-line-strong"
              style={{ left: `${x(a.start)}%`, width: `${(a.end ? x(a.end) : 100) - x(a.start)}%` }}
            />
          ))}
          <span
            className="absolute size-6 -translate-x-1/2 rounded-round border border-ink bg-page"
            style={{ left: `${at}%` }}
          />
        </div>
        <div className="relative flex justify-between text-axis">
          <span>12 am</span>
          <span className="absolute -translate-x-1/2 bg-page px-1 font-strong" style={{ left: `${at}%` }}>
            {time(view.now)}
          </span>
          <span>12 am</span>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex" aria-label="Speed">
          {SPEEDS.map((s) => (
            <span key={s} className={`${BOX} ${s === "15x" ? "bg-ink font-strong text-page" : ""}`}>
              {s}
            </span>
          ))}
        </div>
        <span className="whitespace-nowrap underline">Back to live</span>
      </div>
    </div>
  );
}

const inRange = (from: string, to: string) => (d: ReplayDayInfo) => d.date >= from && d.date <= to;
const GROUPS: { title: string; match: (d: ReplayDayInfo) => boolean }[] = [
  { title: "Heat wave, September 2022", match: inRange("2022-08-31", "2022-09-09") },
  { title: "Rotating outages, August 2020", match: inRange("2020-08-14", "2020-08-18") },
  { title: "Other stress days", match: (d) => d.kind === "stress" && d.date > "2022-09-09" },
  { title: "Normal days", match: (d) => d.kind === "normal" },
];

/** Wireframe of the open day picker. Stress days first, starting with the heat wave. */
export function DayPicker({ days, selected }: { days: ReplayDayInfo[]; selected: string }) {
  return (
    <div className="border border-ink bg-page text-ink">
      {GROUPS.map((g) => {
        const matches = days.filter(g.match);
        const shown = g.title === "Normal days" ? matches.slice(0, 4) : matches;
        return (
          <div key={g.title}>
            <p className="border-b border-line bg-page-sunken px-3 py-2 font-strong">{g.title}</p>
            <ul>
              {shown.map((d) => (
                <li
                  key={d.date}
                  className={`flex min-h-target items-center border-b border-line px-3 ${d.date === selected ? "font-strong" : ""}`}
                >
                  {d.label}
                  {d.date === selected && ", selected"}
                </li>
              ))}
              {shown.length < matches.length && <li className="px-3 py-2">{matches.length - shown.length} more</li>}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
