import type { Alert } from "@/lib/grid/types";
import { STALE_AFTER_MINUTES, type StatusLevel } from "@/lib/status";
import { alertMeaning, alertSource } from "../alerts";
import { day, keepTogether, time, timeRange } from "../format";
import { StatusIcon } from "../icons/status-icon";
import { CONTENT } from "../section";
import { LEVEL_WORDS } from "../status-chip";
import { Ticking } from "../ticking";
import { emergencyStep, type View } from "../view";
import { Fullness } from "./fullness";

const FIELDS: Record<StatusLevel, string> = {
  normal: "border-b border-line",
  tight: "border-b border-transparent bg-tight text-on-tight",
  emergency: "border-b border-transparent bg-emergency text-on-emergency",
  delayed: "border-b border-line bg-delayed-stripes",
};

/** Report names from GridDay.missingReports, in plain words. */
const REPORTS: Record<string, string> = {
  co2: "Emissions",
  fuelsource: "Supply mix",
  demand: "Demand",
  netdemand: "Net demand",
  rtm_forecast: "Capacity forecast",
  storage: "Battery",
};

const GLANCE = "whitespace-nowrap text-glance stretch-glance";
/** Never wider than its column, even on mid-size screens. */
const GLANCE_SIZE = { fontSize: "min(var(--text-glance), 30cqi)" };

/** The flag: one level, one number, one sentence, and the alerts behind it. */
export function StatusHeader({ view }: { view: View | null }) {
  if (!view) {
    return (
      <section aria-label="Grid status" className="border-b border-line">
        <div className={`${CONTENT} @container py-6`}>
          <p className="text-level">Loading</p>
          <p className={GLANCE} style={GLANCE_SIZE}>
            &nbsp;
          </p>
          <p className="mt-3 font-strong">&nbsp;</p>
          <p className="mt-3 text-reason">Getting the latest numbers from CAISO.</p>
          <p className="mt-3 text-small">&nbsp;</p>
        </div>
      </section>
    );
  }

  const { status, day: gridDay, mode } = view;
  const { level, headroom, asOf } = status;
  const current = gridDay.intervals.find((iv) => iv.t === asOf);
  const value = headroom ?? current?.demand ?? null;
  const peak = forecastPeak(view);

  return (
    <section aria-label="Grid status" className={FIELDS[level]}>
      <div className={`${CONTENT} grid gap-x-6 gap-y-6 py-6 desktop:grid-cols-12`}>
        <div className="@container min-w-0 desktop:col-span-8">
          <h2 className="flex flex-wrap items-center gap-x-2 text-level">
            <StatusIcon level={level} className="-ml-1 size-[1.1em] shrink-0" />
            {LEVEL_WORDS[level]}
            {/* EEA 1 fills only this flag, EEA 2 and 3 the whole page. The step says why. */}
            {emergencyStep(status) && (
              <span className="basis-full text-reason font-strong tablet:basis-auto">
                <span className="sr-only">, </span>step {emergencyStep(status)} of 3
              </span>
            )}
          </h2>
          {value === null ? (
            <p className="my-4 text-level">No data</p>
          ) : (
            <p
              className={`${GLANCE} mt-1 -ml-[0.03em] flex gap-[0.07em] [align-items:last_baseline] ${level === "delayed" ? "font-regular" : ""}`}
              style={GLANCE_SIZE}
            >
              <Ticking value={value} />
              {/* The unit and what it counts, stacked so the last line sits on the number's baseline. */}
              <span className="text-[max(0.17em,1rem)] leading-[1.05] tracking-[0]">
                {captionFor(headroom).map((l) => (
                  <span key={l} className="block">
                    {/* The narrowest phones have no room for "forecast". The sentence below says it. */}
                    {l.startsWith("forecast ") ? (
                      <>
                        <span className="@max-[300px]:hidden">forecast </span>
                        {l.slice(9)}
                      </>
                    ) : (
                      l
                    )}{" "}
                  </span>
                ))}
              </span>
            </p>
          )}
          <Steady
            className="mt-4 text-reason"
            text={keepTogether(status.reason)}
            others={view.longestReasons?.map(keepTogether)}
          />
          <Steady
            className="mt-2"
            text={helpFor(value, headroom)}
            others={mode === "replay" && headroom !== null ? [helpFor(1, 1), helpFor(1, -1)] : []}
          />
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-small">
            {asOf && (
              <span>
                Source: CAISO Today&apos;s Outlook, {mode === "replay" && `${day(asOf)}, `}
                {time(asOf)}
              </span>
            )}
            <a
              href="#guide"
              className="relative underline underline-offset-2 before:absolute before:-inset-x-2 before:-inset-y-3"
            >
              How to read this page
            </a>
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-6 border-t border-current pt-4 desktop:col-span-4 desktop:border-t-0 desktop:border-l desktop:pt-0 desktop:pl-6">
          <ActiveAlerts view={view} />
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-x-4 gap-y-2 border-t border-current pt-3">
            <Fact
              name={mode === "live" && !status.dataDelayed ? "In use now" : "In use"}
              value={current?.demand ?? null}
              note={asOf && time(asOf)}
            />
            <Fact
              name="Forecast peak"
              value={peak?.value ?? null}
              note={peak ? time(peak.t) : "None left for this day"}
            />
          </dl>
        </div>
      </div>
    </section>
  );
}

/**
 * Text that changes during replay. The other versions sit behind it, unseen,
 * and hold the space, so the page stays put at any width or text size.
 */
function Steady({ text, others = [], className = "" }: { text: string; others?: string[]; className?: string }) {
  return (
    <div className={`grid max-w-prose text-pretty ${className}`}>
      <p className="[grid-area:1/1]">{text}</p>
      {others.map((o) => (
        <p key={o} aria-hidden="true" className="invisible [grid-area:1/1]">
          {o}
        </p>
      ))}
    </div>
  );
}

function Fact({ name, value, note }: { name: string; value: number | null; note: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-small">{name}</dt>
      <dd>
        <span className="block text-heading">{value === null ? "No data" : <><Ticking value={value} /> MW</>}</span>
        <span className="text-small">{note}</span>
      </dd>
    </div>
  );
}

/** What the number counts. The exact wording, "below forecast capacity", is in the reason. */
function captionFor(headroom: number | null): [string, string] {
  if (headroom === null) return ["MW", "in use"];
  return headroom >= 0 ? ["MW", "to spare"] : ["MW over", "forecast capacity"];
}

/** What the big number means, for someone who has never seen one. */
function helpFor(value: number | null, headroom: number | null): string {
  if (value === null) return "";
  if (headroom === null) return "CAISO has no capacity forecast for this day, so this is the power in use.";
  return headroom >= 0
    ? "The smaller this number gets, the closer the grid is to running short."
    : "More power is in use than CAISO expected to have. Here, bigger is worse.";
}

/** The alerts in effect. With none, the space shows how full the grid is. */
function ActiveAlerts({ view }: { view: View }) {
  const { mode } = view;
  const alerts: Alert[] = view.status.activeAlerts;
  const keepRoom = mode === "replay" && view.alertsInDay > 0;
  const hidden = (shown: number) => alerts.length - shown;
  // Days without a capacity forecast never show the bars, so a phone needs less room.
  const room = view.day.intervals.some((i) => i.raCapacity !== null) ? "min-h-[12lh]" : "min-h-[9lh]";
  return (
    <div className={keepRoom ? `${room} desktop:min-h-[14lh]` : ""}>
      <h2 className="font-strong">Alerts</h2>
      {alerts.length === 0 ? (
        <>
          <p>None in effect</p>
          <Fullness view={view} />
        </>
      ) : (
        <>
          <ul>
            {alerts.slice(0, 3).map((a, i) => (
              <li key={a.id} className={`border-b border-current py-2 ${i > 0 ? "hidden desktop:block" : ""}`}>
                <span className={`block ${i === 0 ? "text-heading" : "font-strong"}`}>{a.label}</span>
                {timeRange(a.start, a.end)}
                {i === 0 && <span className="block">{alertMeaning(a)}</span>}
              </li>
            ))}
          </ul>
          {hidden(1) > 0 && <p className="mt-2 desktop:hidden">{hidden(1)} more in the event log</p>}
          {hidden(3) > 0 && <p className="mt-2 hidden desktop:block">{hidden(3)} more in the event log</p>}
          <p className="mt-2 text-small">
            Source: {alertSource(mode)}
          </p>
        </>
      )}
    </div>
  );
}

function forecastPeak({ day: d, now }: View): { t: string; value: number } | null {
  let peak: { t: string; value: number } | null = null;
  for (const iv of d.intervals) {
    const f = iv.demandForecastHA ?? iv.demandForecastDA;
    if (Date.parse(iv.t) > Date.parse(now) && f !== null && (!peak || f > peak.value)) peak = { t: iv.t, value: f };
  }
  return peak;
}

/** Above the flag: late data that an alert outranks, or a report that failed. Renders nothing when all is well. */
export function DataStrip({ view }: { view: View | null }) {
  if (!view) return null;
  const { status, day: d, now, mode } = view;
  const messages: string[] = [];
  if (status.dataDelayed && status.level !== "delayed" && status.asOf) {
    const minutes = Math.round((Date.parse(now) - Date.parse(status.asOf)) / 60_000);
    if (minutes > STALE_AFTER_MINUTES) messages.push(`Data is ${minutes} minutes late. Last update ${time(status.asOf)}.`);
  }
  // In replay, a missing report is a fact about the past, and its section says so.
  if (mode === "live") {
    for (const r of d.missingReports) messages.push(`${REPORTS[r] ?? r} data from CAISO is missing.`);
    if (view.alertsMissing) messages.push("CAISO alerts didn't load, so an alert may be missing.");
  }
  if (view.alertsUnknown) messages.push("CAISO's alert history isn't available for this day, so the level comes from the numbers alone.");
  if (messages.length === 0) return null;
  return (
    <div className="border-b border-line bg-page text-ink">
      <p className={`${CONTENT} flex items-center gap-2 py-2 font-strong text-small`}>
        <StatusIcon level="delayed" className="size-icon-control shrink-0" />
        {messages.join(" ")}
      </p>
    </div>
  );
}
