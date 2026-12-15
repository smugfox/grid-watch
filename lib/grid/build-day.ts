/**
 * Merge the Today's Outlook reports for one Pacific day into a GridDay.
 * One report failing never sinks the others: it becomes a Problem, and its
 * fields stay null.
 */
import { isFallBackDay } from "../caiso/time";
import { OutlookParseError, parseOutlookCsv, type ParsedRow } from "../caiso/outlook/parse";
import { CO2, DEMAND, FUEL_SOURCE, NET_DEMAND, RTM_FORECAST, STORAGE } from "../caiso/outlook/reports";
import type { Co2Source, Fuel, GridDay, Interval } from "./types";

export type ReportName = "demand" | "netdemand" | "fuelsource" | "storage" | "co2" | "rtm_forecast";
export const REPORT_NAMES: readonly ReportName[] = ["demand", "netdemand", "fuelsource", "storage", "co2", "rtm_forecast"];

/** Raw CSV text per report. null = the file doesn't exist for this day (e.g. 404). */
export type ReportTexts = Record<ReportName, string | null>;

export type Problem = { source: string; message: string };

const FUELS: Fuel[] = ["solar", "wind", "geothermal", "biomass", "biogas", "smallHydro", "coal", "nuclear", "naturalGas", "largeHydro", "batteries", "imports", "other"];
const CO2_SOURCES: Co2Source[] = ["biogas", "biomass", "naturalGas", "coal", "imports", "geothermal"];

function emptyInterval(t: string): Interval {
  return {
    t,
    demand: null,
    demandForecastDA: null,
    demandForecastHA: null,
    netDemand: null,
    netDemandForecast: null,
    demandResponse: null,
    raCapacity: null,
    netRaCapacity: null,
    reserveRequirement: null,
    fuel: Object.fromEntries(FUELS.map((f) => [f, null])) as Interval["fuel"],
    co2: Object.fromEntries(CO2_SOURCES.map((c) => [c, null])) as Interval["co2"],
    co2Total: null,
  };
}

export function buildDay(date: string, texts: ReportTexts): { day: GridDay; problems: Problem[] } {
  const problems: Problem[] = [];
  const missingReports: string[] = [];
  const byTime = new Map<string, Interval>();
  const at = (t: string) => {
    let iv = byTime.get(t);
    if (!iv) byTime.set(t, (iv = emptyInterval(t)));
    return iv;
  };

  function rowsOf<K extends string>(name: ReportName, parse: (text: string) => { rows: ParsedRow<K>[] }): ParsedRow<K>[] {
    const text = texts[name];
    if (text === null) {
      missingReports.push(name);
      return [];
    }
    try {
      return parse(text).rows;
    } catch (err) {
      missingReports.push(name);
      const message = err instanceof OutlookParseError ? err.message : `${name}.csv: ${(err as Error).message}`;
      problems.push({ source: "outlook", message });
      return [];
    }
  }

  for (const r of rowsOf("demand", (x) => parseOutlookCsv(DEMAND, x, date))) {
    Object.assign(at(r.t), {
      demand: r.demand,
      demandForecastDA: r.demandForecastDA,
      demandForecastHA: r.demandForecastHA,
      demandResponse: r.demandResponse,
    });
  }
  for (const r of rowsOf("netdemand", (x) => parseOutlookCsv(NET_DEMAND, x, date))) {
    Object.assign(at(r.t), { netDemand: r.netDemand, netDemandForecast: r.netDemandForecast });
  }
  for (const r of rowsOf("fuelsource", (x) => parseOutlookCsv(FUEL_SOURCE, x, date))) {
    const iv = at(r.t);
    for (const f of FUELS) iv.fuel[f] = r[f];
  }
  for (const r of rowsOf("storage", (x) => parseOutlookCsv(STORAGE, x, date))) {
    // storage.csv is the more detailed battery source; fill if fuelsource didn't.
    const iv = at(r.t);
    iv.fuel.batteries ??= r.batteriesTotal;
  }
  for (const r of rowsOf("co2", (x) => parseOutlookCsv(CO2, x, date))) {
    const iv = at(r.t);
    for (const c of CO2_SOURCES) iv.co2[c] = r[c];
    const known = CO2_SOURCES.map((c) => r[c]).filter((v): v is number => v !== null);
    iv.co2Total = known.length ? known.reduce((a, b) => a + b, 0) : null;
  }
  for (const r of rowsOf("rtm_forecast", (x) => parseOutlookCsv(RTM_FORECAST, x, date))) {
    Object.assign(at(r.t), {
      raCapacity: r.raCapacity,
      netRaCapacity: r.netRaCapacity,
      reserveRequirement: r.reserveRequirement ?? r.reserveRequirementForecast,
    });
  }

  const intervals = [...byTime.values()].sort((a, b) => a.t.localeCompare(b.t));
  return {
    day: { date, intervals, source: "outlook", dstGap: isFallBackDay(date), missingReports },
    problems,
  };
}

/** The latest interval with actual demand: "now" for a live day, the last interval for a past one. */
export function latestActual(day: GridDay): Interval | undefined {
  for (let i = day.intervals.length - 1; i >= 0; i--) {
    if (day.intervals[i].demand !== null) return day.intervals[i];
  }
  return undefined;
}
