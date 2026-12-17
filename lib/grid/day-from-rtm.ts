/**
 * A day built from rtm_forecast.csv alone: demand, the day-ahead forecast, capacity and the
 * reserve requirement. That is all the status rule needs, so the day-level index reads one
 * file per day instead of six. Kept apart from day-index.ts so the browser doesn't load the parser.
 */
import { parseOutlookCsv } from "../caiso/outlook/parse";
import { RTM_FORECAST } from "../caiso/outlook/reports";
import { isFallBackDay } from "../caiso/time";
import type { GridDay, Interval } from "./types";

/** A day from rtm_forecast.csv alone: demand, the day-ahead forecast, capacity and reserves. */
export function dayFromRtm(date: string, text: string): GridDay {
  const { rows } = parseOutlookCsv(RTM_FORECAST, text, date);
  const intervals: Interval[] = rows.map((r) => ({
    t: r.t,
    demand: r.demand ?? null,
    demandForecastDA: r.demandForecastDA ?? null,
    demandForecastHA: null,
    netDemand: null,
    netDemandForecast: null,
    demandResponse: null,
    raCapacity: r.raCapacity,
    netRaCapacity: r.netRaCapacity ?? null,
    reserveRequirement: r.reserveRequirement ?? r.reserveRequirementForecast ?? null,
    fuel: {} as Interval["fuel"],
    co2: {} as Interval["co2"],
    co2Total: null,
  }));
  return { date, intervals, source: "outlook", dstGap: isFallBackDay(date), missingReports: [] };
}
