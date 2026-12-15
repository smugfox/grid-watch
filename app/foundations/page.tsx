import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StatusIcon } from "@/components/icons/status-icon";
import { getReplayDay } from "@/lib/grid/replay-store";
import type { Fuel, Interval } from "@/lib/grid/types";
import { formatPacificTime, getStatus, type StatusLevel } from "@/lib/status";
import { CurvesSpecimen, FuelStackSpecimen } from "./charts";
import { contrast, loadTokens, type Token } from "./tokens";

export const metadata: Metadata = { title: "Foundations, Grid Watch", robots: { index: false } };

/** Design reference for docs/design/foundations.md. Dev only: 404 in production. */

const FUELS: { key: Fuel; token: string; name: string }[] = [
  { key: "nuclear", token: "nuclear", name: "Nuclear" },
  { key: "geothermal", token: "geothermal", name: "Geothermal" },
  { key: "biomass", token: "biomass", name: "Biomass" },
  { key: "biogas", token: "biogas", name: "Biogas" },
  { key: "smallHydro", token: "small-hydro", name: "Small hydro" },
  { key: "largeHydro", token: "large-hydro", name: "Large hydro" },
  { key: "coal", token: "coal", name: "Coal" },
  { key: "naturalGas", token: "natural-gas", name: "Natural gas" },
  { key: "other", token: "other", name: "Other" },
  { key: "imports", token: "imports", name: "Imports" },
  { key: "wind", token: "wind", name: "Wind" },
  { key: "solar", token: "solar", name: "Solar" },
  { key: "batteries", token: "batteries", name: "Batteries" },
];

const PAIRS: [text: string, surface: string, minimum: number][] = [
  ["ink", "page", 4.5],
  ["ink", "page-sunken", 4.5],
  ["ink-muted", "page", 4.5],
  ["ink-muted", "page-sunken", 4.5],
  ["on-tight", "tight", 4.5],
  ["on-emergency", "emergency", 4.5],
  ["on-emergency", "chart-reserve-on-emergency", 4.5],
  ["ink", "delayed", 4.5],
  ["ink-muted", "delayed", 4.5],
  ["line-strong", "page", 3],
  ["chart-net-demand", "page", 3],
  ["chart-net-demand", "chart-reserve", 3],
  ["chart-capacity", "page", 3],
];

const LABELS: Record<StatusLevel, string> = {
  normal: "Normal",
  tight: "Tight",
  emergency: "Emergency",
  delayed: "Delayed",
};

const FIELDS: Record<StatusLevel, string> = {
  normal: "",
  tight: "bg-tight text-on-tight",
  emergency: "bg-emergency text-on-emergency",
  delayed: "bg-delayed-stripes",
};

const mw = (n: number) => `${n < 0 ? "−" : ""}${Math.abs(n).toLocaleString("en-US")}`;

/** Keeps "7,483 MW" and "9:00 pm PT" on one line. */
const keepTogether = (s: string) => s.replace(/ (MW|am PT|pm PT)/g, (_, unit: string) => `\u00a0${unit.replace(" ", "\u00a0")}`);

const dateFormat = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium" });
const when = (iso: string) => `${dateFormat.format(new Date(iso))}, ${keepTogether(formatPacificTime(iso))}`;

/** A real moment from a stored day. `lateBy` hides the last minutes to simulate late data. */
async function moment(date: string, now: string, lateBy = 0) {
  const stored = await getReplayDay(date);
  if (!stored) throw new Error(`No stored day ${date}`);
  const cutoff = Date.parse(now) - lateBy * 60_000;
  const hide = (iv: Interval): Interval => (Date.parse(iv.t) > cutoff ? { ...iv, demand: null, netDemand: null } : iv);
  const day = { ...stored.day, intervals: stored.day.intervals.map(hide) };
  const status = getStatus(day, stored.alerts, now);
  const current = day.intervals.find((iv) => iv.t === status.asOf);
  if (!current) throw new Error(`No demand on ${date} at ${now}`);
  return { day, now, status, current, lateBy };
}
type Moment = Awaited<ReturnType<typeof moment>>;

export default async function FoundationsPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const { groups, mismatches, value } = loadTokens();
  const color = (name: string) => value(`--color-${name}`);
  const group = (title: string) => groups.find((g) => g.title === title)?.tokens ?? [];

  const [normal, tight, eea1, eea3, delayed, lateEmergency, ahead] = await Promise.all([
    moment("2025-07-23", "2025-07-23T22:00:00.000Z"),
    moment("2022-09-01", "2022-09-02T00:00:00.000Z"),
    moment("2023-07-20", "2023-07-21T03:00:00.000Z"),
    moment("2022-09-06", "2022-09-07T00:30:00.000Z"),
    moment("2025-07-23", "2025-07-23T22:00:00.000Z", 25),
    moment("2022-09-06", "2022-09-07T00:30:00.000Z", 25),
    moment("2022-09-06", "2022-09-06T21:00:00.000Z"),
  ]);

  return (
    <main className="mx-auto flex max-w-content flex-col gap-24 px-4 py-12 tablet:px-8 desktop:px-16">
      <header className="flex flex-col gap-3">
        <h1 className="text-level">Grid Watch foundations</h1>
        <p className="max-w-prose">
          Reference for the design tokens. Not the console. Numbers are real CAISO readings from stored days. Not an
          official CAISO product.
        </p>
        {mismatches.length === 0 ? (
          <p className="text-small text-ink-muted">globals.css and tokens.md match.</p>
        ) : (
          <div role="alert" className="border border-ink p-4">
            <p className="font-strong">globals.css and tokens.md differ</p>
            <ul>
              {mismatches.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}
      </header>

      <Section title="Status" note="Four levels. Each reads from its icon, word and field size, not only its color.">
        <div className="grid gap-6 desktop:grid-cols-2">
          <Flag name="Normal: no field" m={normal} />
          <Flag name="Tight: the flag fills" m={tight} />
          <Flag name="Emergency, EEA 1: the flag fills" m={eea1} />
          <Flag name="Delayed (simulated)" m={delayed} />
          <Flag name="Emergency, EEA 2 and 3: the whole screen fills" m={eea3} wholeScreen />
          <Flag name="Emergency with late data (simulated)" m={lateEmergency} wholeScreen />
        </div>
      </Section>

      <Section title="Type" note="Archivo, with tabular figures everywhere.">
        <div className="flex flex-col gap-8">
          <Sample token="text-glance stretch-glance">
            <span className="text-glance stretch-glance">{mw(tight.status.headroom ?? 0)}</span>
          </Sample>
          <Sample token="text-level">
            <span className="text-level">Emergency</span>
          </Sample>
          <Sample token="text-figure stretch-figure">
            <span className="text-figure stretch-figure">{mw(eea3.current.co2Total ?? 0)} mTCO2/h</span>
          </Sample>
          <Sample token="text-heading">
            <span className="text-heading">Supply mix</span>
          </Sample>
          <Sample token="text-reason">
            <span className="block max-w-prose text-reason">{tight.status.reason}</span>
          </Sample>
          <Sample token="text-body">
            <span className="block max-w-prose text-body">
              Net demand is demand minus solar and wind. It was {mw(tight.current.netDemand ?? 0)} MW.
            </span>
          </Sample>
          <Sample token="text-small">
            <span className="text-small text-ink-muted">Source: CAISO Today&apos;s Outlook, {when(tight.now)}</span>
          </Sample>
          <Sample token="text-axis">
            <span className="text-axis">6 am, noon, 6 pm, 50,000 MW</span>
          </Sample>
          <Sample token="Digits line up">
            <span className="inline-block text-right">
              {[normal, tight, eea3].map((m) => (
                <span key={m.now} className="block">
                  {mw(m.current.demand ?? 0)} MW
                </span>
              ))}
              <span className="block">{mw(normal.current.fuel.batteries ?? 0)} MW</span>
            </span>
          </Sample>
        </div>
      </Section>

      <Section title="Color">
        <div className="grid gap-12 tablet:grid-cols-2">
          <Swatches title="Neutrals" tokens={group("Neutrals")} />
          <Swatches title="Status" tokens={group("Status")} />
          <Swatches title="Chart" tokens={group("Chart").filter((t) => t.name.startsWith("--color-"))} />
          <div>
            <h3 className="mb-3 font-strong">Contrast, measured from the CSS</h3>
            <table className="w-full text-left text-small">
              <thead className="bg-page-sunken">
                <tr className="h-row">
                  <th className="px-2">Pair</th>
                  <th className="px-2 text-right">Ratio</th>
                  <th className="px-2 text-right">Needs</th>
                  <th className="px-2">AA</th>
                </tr>
              </thead>
              <tbody>
                {PAIRS.map(([text, surface, minimum]) => {
                  const ratio = contrast(color(text), color(surface));
                  return (
                    <tr key={text + surface} className="h-row border-b border-line">
                      <td className="px-2">
                        {text} on {surface}
                      </td>
                      <td className="px-2 text-right">{ratio.toFixed(1)}</td>
                      <td className="px-2 text-right">{minimum}</td>
                      <td className="px-2">{ratio >= minimum ? "Pass" : "Fail"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <Section
        title="Chart colors on a real day"
        note="Sep 6, 2022, at 2:00 pm and 5:30 pm PT. Demand inside the reserve band means the margin is below the reserve requirement."
      >
        <div className="grid gap-6 desktop:grid-cols-2">
          <div className="min-w-0 py-4">
            <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Chart, scrolls sideways on small screens">
              <CurvesSpecimen day={ahead.day} now={ahead.now} onRed={false} />
            </div>
            <ChartKey onRed={false} />
          </div>
          <div className="min-w-0 bg-emergency p-4 text-on-emergency">
            <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Chart, scrolls sideways on small screens">
              <CurvesSpecimen day={eea3.day} now={eea3.now} onRed />
            </div>
            <ChartKey onRed />
          </div>
        </div>
      </Section>

      <Section
        title="Fuels"
        note="In stack order, top to bottom as drawn. Charging batteries and exports draw below zero."
      >
        <div className="grid gap-12 desktop:grid-cols-2">
          {[eea3, normal].map((m) => (
            <div key={m.now} className="flex min-w-0 flex-col gap-3">
              <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Chart, scrolls sideways on small screens">
                <FuelStackSpecimen
                day={m.day}
                fuels={FUELS.map((f) => ({ key: f.key, color: `var(--color-fuel-${f.token})` }))}
              />
              </div>
              <p className="text-small text-ink-muted">Values at {when(m.now)}. Source: CAISO Today&apos;s Outlook</p>
              <ul>
                {FUELS.toReversed().map((f) => (
                  <li key={f.key} className="flex h-row items-center gap-2 border-b border-line">
                    <span className="size-4" style={{ background: `var(--color-fuel-${f.token})` }} />
                    <span>{f.name}</span>
                    <span className="text-small text-ink-muted">
                      {color(`fuel-${f.token}`)}, {contrast(color(`fuel-${f.token}`), color("page")).toFixed(1)}
                    </span>
                    <span className="ml-auto">{fuelValue(f.key, m.current.fuel[f.key])}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Icons" note="Drawn on a 24px grid with 2px strokes. Shown at 16, 24 and 64px.">
        <ul className="grid grid-cols-2 gap-8 tablet:grid-cols-4">
          {(Object.keys(LABELS) as StatusLevel[]).map((level) => (
            <li key={level} className="flex flex-col gap-3">
              <span className="flex items-end gap-4">
                <StatusIcon level={level} className="size-icon-text" />
                <StatusIcon level={level} className="size-icon-list" />
                <StatusIcon level={level} className="size-16" />
              </span>
              {LABELS[level]}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Space">
        <ul className="flex flex-col gap-2">
          {group("Space and layout")
            .filter((t) => t.name.startsWith("--spacing-"))
            .map((t) => (
              <li key={t.name} className="flex flex-wrap items-center gap-x-4">
                <span className="w-24 text-small">{t.value}</span>
                <span className="h-4 bg-ink" style={{ width: `var(${t.name})` }} />
                <span className="text-small text-ink-muted">
                  {t.name}: {t.use}
                </span>
              </li>
            ))}
        </ul>
      </Section>

      <Section title="Motion" note="Hover or focus a row to play it. With reduced motion on, the bar changes at once.">
        <ul className="flex flex-col">
          {(
            [
              ["--motion-tick", "motion-tick"],
              ["--motion-chart", "motion-chart"],
              ["--motion-raise", "motion-raise"],
              ["--motion-lower", "motion-lower"],
            ] as const
          ).map(([name, utility]) => {
            const token = group("Motion").find((t) => t.name === name);
            return (
              <li key={name} tabIndex={0} className="group border-b border-line py-3">
                <span className="flex flex-wrap justify-between gap-x-4">
                  <span>{token?.use}</span>
                  <span className="text-small text-ink-muted">
                    {name}, {token?.value}
                  </span>
                </span>
                <span className="mt-2 block h-2 bg-page-sunken">
                  <span className={`block h-2 w-0 bg-ink group-hover:w-full group-focus:w-full ${utility}`} />
                </span>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Every token" note="Names and notes from tokens.md, values from globals.css.">
        <div className="flex flex-col gap-12">
          {groups.map((g) => (
            <div key={g.title}>
              <h3 className="mb-3 font-strong">{g.title}</h3>
              <dl className="text-small">
                {g.tokens.map((t) => (
                  <div
                    key={t.name}
                    className="grid gap-x-6 border-b border-line py-2 tablet:grid-cols-3 [&>*]:min-w-0 [&>*]:break-words"
                  >
                    <dt className="font-strong">{t.name}</dt>
                    <dd>{t.value}</dd>
                    <dd className="text-ink-muted">{t.use.replaceAll("`", "")}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </Section>
    </main>
  );
}

function fuelValue(key: Fuel, v: number | null): string {
  if (v === null) return "No data";
  const word = v < 0 ? { batteries: "Charging, ", imports: "Exporting, " }[key as string] ?? "" : "";
  return `${word}${mw(v)} MW`;
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-heading">{title}</h2>
      {note && <p className="max-w-prose text-ink-muted">{note}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Flag({ name, m, wholeScreen = false }: { name: string; m: Moment; wholeScreen?: boolean }) {
  const { status, current } = m;
  const { level, headroom } = status;
  const late = status.dataDelayed && level !== "delayed";
  const time = status.asOf ? keepTogether(formatPacificTime(status.asOf)) : "";
  return (
    <article className="flex min-w-0 flex-col gap-2">
      <h3 className="font-strong">{name}</h3>
      <div className={`flex grow flex-col ${wholeScreen ? FIELDS[level] : "border border-line"}`}>
        {late && (
          <p className="flex items-center gap-2 bg-page px-4 py-2 font-strong text-small text-ink">
            <StatusIcon level="delayed" className="size-icon-control shrink-0" />
            Data is {m.lateBy} minutes late. Last update {time}.
          </p>
        )}
        <div className={`grow p-4 tablet:p-6 ${wholeScreen ? "" : FIELDS[level]}`}>
          <p className="flex items-center gap-2 text-level">
            <StatusIcon level={level} className="size-[1.1em] shrink-0" />
            {LABELS[level]}
          </p>
          <p
            className={`mt-4 whitespace-nowrap text-glance stretch-glance ${level === "delayed" ? "font-regular" : ""}`}
            style={{ fontSize: "min(var(--text-glance), 8rem)" }}
          >
            {mw(Math.abs(headroom ?? current.demand ?? 0))}
            <span className="ml-1 text-[0.25em] tracking-[0]">MW</span>
          </p>
          <p className="mt-3 mb-3 font-strong">
            {(headroom ?? 0) >= 0 ? "below" : "above"} forecast capacity{status.dataDelayed && `, at ${time}`}
          </p>
          <p className="max-w-reason text-reason text-pretty">{keepTogether(status.reason)}</p>
          <p className={`mt-3 text-small ${level === "normal" || level === "delayed" ? "text-ink-muted" : ""}`}>
            Source: CAISO Today&apos;s Outlook, {when(status.asOf ?? m.now)}
          </p>
        </div>
        {wholeScreen && (
          <div className="overflow-x-auto p-4 tablet:p-6" tabIndex={0} role="group" aria-label="Chart, scrolls sideways on small screens">
            <CurvesSpecimen day={m.day} now={status.asOf ?? m.now} onRed />
          </div>
        )}
      </div>
    </article>
  );
}

function Sample({ token, children }: { token: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-line pb-4">
      <p className="mb-2 text-small text-ink-muted">{token}</p>
      <div>{children}</div>
    </div>
  );
}

function Swatches({ title, tokens }: { title: string; tokens: Token[] }) {
  return (
    <div>
      <h3 className="mb-3 font-strong">{title}</h3>
      <ul className="flex flex-col gap-2">
        {tokens.map((t) => (
          <li key={t.name} className="flex items-center gap-3">
            <span className="size-12 shrink-0 border border-line" style={{ background: `var(${t.name})` }} />
            <span>
              <span className="block">
                {t.name.replace("--color-", "")} <span className="text-ink-muted">{t.value}</span>
              </span>
              <span className="block text-small text-ink-muted">{t.use.replaceAll("`", "")}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ChartKey({ onRed }: { onRed: boolean }) {
  const line = (token: string) => (onRed ? "var(--color-on-emergency)" : `var(--color-chart-${token})`);
  const rows: [label: string, color: string, width: string, dash?: string, round?: boolean][] = [
    ["Demand", line("demand"), "var(--stroke-width-demand)"],
    ["Demand forecast", line("demand"), "var(--stroke-width-forecast)", "var(--dash-forecast)"],
    ["Net demand", line("net-demand"), "var(--stroke-width-net-demand)"],
    [
      "Net demand forecast",
      line("net-demand"),
      "var(--stroke-width-forecast)",
      onRed ? "var(--dash-net-demand-on-emergency)" : "var(--dash-forecast)",
      onRed,
    ],
    ["Forecast capacity", line("capacity"), "var(--stroke-width-capacity)"],
    ["Reserve band", `var(--color-chart-reserve${onRed ? "-on-emergency" : ""})`, "14px"],
  ];
  return (
    <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-small">
      {rows.map(([label, stroke, strokeWidth, strokeDasharray, round]) => (
        <li key={label} className="flex items-center gap-2">
          <svg viewBox="0 0 32 16" className="h-4 w-8" aria-hidden="true">
            <path d="M0 8H32" stroke={stroke} strokeLinecap={round ? "round" : "butt"} style={{ strokeWidth, strokeDasharray }} />
          </svg>
          {label}
        </li>
      ))}
    </ul>
  );
}
