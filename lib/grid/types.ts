/**
 * The normalized shapes the rest of the app uses. Every time is UTC ISO.
 * See docs/api.md for how these reach the client.
 */

export type Source = "outlook" | "oasis" | "caiso-alerts-api" | "curated";

export type Fuel =
  | "solar"
  | "wind"
  | "geothermal"
  | "biomass"
  | "biogas"
  | "smallHydro"
  | "coal"
  | "nuclear"
  | "naturalGas"
  | "largeHydro"
  | "batteries"
  | "imports"
  | "other";

export type Co2Source = "biogas" | "biomass" | "naturalGas" | "coal" | "imports" | "geothermal";

/** One 5-minute interval. Null means CAISO had no value (future, or not reported). */
export type Interval = {
  t: string;
  /** MW. Actual demand (telemetry). */
  demand: number | null;
  demandForecastDA: number | null;
  demandForecastHA: number | null;
  /** MW. Demand minus solar and wind. */
  netDemand: number | null;
  netDemandForecast: number | null;
  /** Non-null only while CAISO reports demand response. */
  demandResponse: number | null;
  /** MW. CAISO's resource adequacy capacity forecast. */
  raCapacity: number | null;
  netRaCapacity: number | null;
  /** MW of operating reserves CAISO must hold. */
  reserveRequirement: number | null;
  /** MW by fuel. Batteries and solar can be negative (charging, station load). */
  fuel: Record<Fuel, number | null>;
  /** mTCO2/h by source. */
  co2: Record<Co2Source, number | null>;
  /** mTCO2/h, sum of co2. */
  co2Total: number | null;
};

export type GridDay = {
  /** Pacific calendar day, YYYY-MM-DD. */
  date: string;
  intervals: Interval[];
  /** All intervals come from Today's Outlook telemetry and forecasts. */
  source: "outlook";
  /** True on the fall-back day: one hour of data is missing. */
  dstGap: boolean;
  /** Reports that were missing or failed for this day. */
  missingReports: string[];
};

export type AlertLevel = "flex" | "rmo" | "eea_watch" | "eea_1" | "eea_2" | "eea_3" | "other";

export type Alert = {
  id: string;
  level: AlertLevel;
  /** CAISO's own wording, e.g. "Flex Alert" or "EEA 3". */
  label: string;
  start: string;
  /** Null if CAISO didn't give an end time. */
  end: string | null;
  source: Source;
  sourceUrl?: string;
  messages?: string[];
};

/** Levels that make the grid an emergency. */
export const EMERGENCY_LEVELS: readonly AlertLevel[] = ["eea_1", "eea_2", "eea_3"];
/** Levels that make the grid tight on their own. */
export const TIGHT_LEVELS: readonly AlertLevel[] = ["flex", "rmo", "eea_watch"];
