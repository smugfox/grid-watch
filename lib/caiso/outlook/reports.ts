/**
 * Column definitions for each Today's Outlook report we use. Columns are
 * matched by header name, never by position. `headers` lists every name CAISO
 * has used for the column (first match wins). Optional columns may be absent
 * in some years. See docs/data-notes.md for what each file contains.
 */

export type ColumnDef = { headers: readonly string[]; optional?: boolean };
export type ReportDef = {
  report: string;
  /** "hhmm" for "HH:MM" rows (date from context), "datetime" for "MM/DD/YYYY HH:MM". */
  time: "hhmm" | "datetime";
  columns: Record<string, ColumnDef>;
};

const col = (header: string | readonly string[], optional = false): ColumnDef => ({
  headers: typeof header === "string" ? [header] : header,
  optional,
});

export const DEMAND = {
  report: "demand",
  time: "hhmm",
  columns: {
    demandForecastDA: col("Day ahead forecast"),
    demandForecastHA: col("Hour ahead forecast"),
    demand: col("Current demand"),
    demandResponse: col("Demand response", true),
  },
} as const satisfies ReportDef;

export const NET_DEMAND = {
  report: "netdemand",
  time: "hhmm",
  columns: {
    netDemand: col("Net demand"),
    netDemandForecast: col("Net demand forecast", true), // not in 2020 files
  },
} as const satisfies ReportDef;

export const FUEL_SOURCE = {
  report: "fuelsource",
  time: "hhmm",
  columns: {
    solar: col("Solar"),
    wind: col("Wind"),
    geothermal: col("Geothermal", true),
    biomass: col("Biomass", true),
    biogas: col("Biogas", true),
    smallHydro: col("Small hydro", true),
    coal: col("Coal", true),
    nuclear: col("Nuclear", true),
    naturalGas: col("Natural Gas"),
    largeHydro: col("Large Hydro", true),
    batteries: col("Batteries", true),
    imports: col("Imports"),
    other: col("Other", true),
  },
} as const satisfies ReportDef;

export const STORAGE = {
  report: "storage",
  time: "hhmm",
  columns: {
    // "Batteries" in 2022, "Total batteries" by 2026.
    batteriesTotal: col(["Total batteries", "Batteries"]),
    batteriesStandalone: col("Stand-alone batteries", true),
    batteriesHybrid: col("Hybrid batteries", true),
  },
} as const satisfies ReportDef;

export const CO2 = {
  report: "co2",
  time: "hhmm",
  columns: {
    biogas: col("Biogas CO2", true),
    biomass: col("Biomass CO2", true),
    naturalGas: col("Natural Gas CO2"),
    coal: col("Coal CO2", true),
    imports: col("Imports CO2"),
    geothermal: col("Geothermal CO2", true),
  },
} as const satisfies ReportDef;

export const RTM_FORECAST = {
  report: "rtm_forecast",
  time: "datetime",
  columns: {
    // Demand and its day-ahead forecast repeat demand.csv. The day-level index reads them from
    // here so one file per day is enough; buildDay keeps taking them from demand.csv.
    demand: col("Demand", true),
    demandForecastDA: col("Day-ahead demand forecast", true),
    raCapacity: col("Resource adequacy capacity forecast"),
    netRaCapacity: col("Net resource adequacy capacity forecast", true),
    reserveRequirement: col("Reserve requirement", true),
    reserveRequirementForecast: col("Reserve requirement forecast", true),
  },
} as const satisfies ReportDef;

export const CSV_REPORTS = [DEMAND, NET_DEMAND, FUEL_SOURCE, STORAGE, CO2, RTM_FORECAST] as const;
