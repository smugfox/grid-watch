import type { Alert } from "@/lib/grid/types";
import { STALE_AFTER_MINUTES, type StatusLevel } from "@/lib/status";
import { alertMeaning } from "../alerts";
import { day, keepTogether, mw, num, time, timeRange } from "../format";
import { StatusIcon } from "../icons/status-icon";
import { CONTENT } from "../section";
import type { View } from "../view";

const WORDS: Record<StatusLevel, string> = {
  normal: "Normal",
  tight: "Tight",
  emergency: "Emergency",
  delayed: "Delayed",
};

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
          <p className="flex items-center gap-2 text-level">
            <StatusIcon level={level} className="size-[1.1em] shrink-0" />
            {WORDS[level]}
          </p>
          {value === null ? (
            <p className="my-4 text-level">No data</p>
          ) : (
            <p className={`${GLANCE} mt-2 ${level === "delayed" ? "font-regular" : ""}`} style={GLANCE_SIZE}>
              {num(Math.abs(value))}
              <span className="ml-1 text-[0.25em] tracking-[0]">MW</span>
            </p>
          )}
          <p className="mt-3 font-strong">
            {headroom === null
              ? "demand. No capacity forecast for this day."
              : `${headroom >= 0 ? "below" : "above"} forecast capacity`}
            {status.dataDelayed && asOf && `, at ${time(asOf)}`}
          </p>
          <Steady
            text={helpFor(value, headroom)}
            others={mode === "replay" && headroom !== null ? [helpFor(1, 1), helpFor(1, -1)] : []}
          />
          <p>
            <a href="#guide" className="underline">
              How to read this page
            </a>
          </p>
          <Steady
            className="mt-3 text-reason"
            text={keepTogether(status.reason)}
            others={view.longestReasons?.map(keepTogether)}
          />
          {asOf && (
            <p className="mt-3 text-small">
              Source: CAISO Today&apos;s Outlook, {mode === "replay" && `${day(asOf)}, `}
              {time(asOf)}
            </p>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-6 border-t border-current pt-4 desktop:col-span-4 desktop:border-t-0 desktop:border-l desktop:pt-0 desktop:pl-6">
          <ActiveAlerts alerts={status.activeAlerts} mode={mode} keepRoom={mode === "replay" && view.alertsInDay > 0} />
          <div>
            <h2 className="font-strong">Forecast peak, rest of the day</h2>
            <p>{peak ? `${mw(peak.value)}, ${time(peak.t)}` : "No forecast left for this day"}</p>
          </div>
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

/** What the big number means, for someone who has never seen one. */
function helpFor(value: number | null, headroom: number | null): string {
  if (value === null) return "";
  if (headroom === null) return "The power in use at this moment.";
  return headroom >= 0
    ? "The power left to spare. The smaller this gets, the closer the grid is to running short."
    : "More power is in use than CAISO expected to have. Here, bigger is worse.";
}

function ActiveAlerts({ alerts, mode, keepRoom }: { alerts: Alert[]; mode: View["mode"]; keepRoom: boolean }) {
  const hidden = (shown: number) => alerts.length - shown;
  return (
    <div className={keepRoom ? "min-h-[10lh] desktop:min-h-[14lh]" : ""}>
      <h2 className="font-strong">Alerts</h2>
      {alerts.length === 0 ? (
        <p>None in effect</p>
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
            Source: {mode === "live" ? "CAISO alerts" : "CAISO Grid Emergencies History Report"}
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
  }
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
