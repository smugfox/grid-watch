import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { OutlookParseError, parseOutlookCsv } from "@/lib/caiso/outlook/parse";
import { CO2, DEMAND, FUEL_SOURCE, NET_DEMAND, RTM_FORECAST, STORAGE } from "@/lib/caiso/outlook/reports";
import { parseStats } from "@/lib/caiso/outlook/stats";

const fixture = (day: string, file: string) =>
  readFileSync(path.join(import.meta.dirname, "fixtures/outlook", day, file), "utf8");

describe("a full past day (2022-09-06)", () => {
  const day = "2022-09-06";

  it("parses demand: 288 intervals, next-day 00:00 dropped", () => {
    const { rows, missingOptional } = parseOutlookCsv(DEMAND, fixture(day, "demand.csv"), day);
    expect(rows).toHaveLength(288);
    expect(rows[0]).toEqual({
      t: "2022-09-06T07:00:00.000Z",
      demandForecastDA: 34981,
      demandForecastHA: 34342,
      demand: 34372,
      demandResponse: null,
    });
    expect(rows.at(-1)!.t).toBe("2022-09-07T06:55:00.000Z");
    expect(missingOptional).toEqual([]);
  });

  it("finds the 5-minute peak at 16:55 PDT", () => {
    const { rows } = parseOutlookCsv(DEMAND, fixture(day, "demand.csv"), day);
    const peak = rows.reduce((a, b) => ((b.demand ?? 0) > (a.demand ?? 0) ? b : a));
    expect(peak).toMatchObject({ t: "2022-09-06T23:55:00.000Z", demand: 51426 });
  });

  it("reads demand response only where CAISO filled it", () => {
    const { rows } = parseOutlookCsv(DEMAND, fixture(day, "demand.csv"), day);
    expect(rows.filter((r) => r.demandResponse !== null)).toHaveLength(60);
  });

  it("parses every other report for the day", () => {
    for (const def of [NET_DEMAND, FUEL_SOURCE, STORAGE, CO2]) {
      const file = `${def.report}.csv`;
      expect(parseOutlookCsv(def, fixture(day, file), day).rows, file).toHaveLength(288);
    }
  });

  it("reads 2022's single Batteries column as the total", () => {
    const { rows, missingOptional } = parseOutlookCsv(STORAGE, fixture(day, "storage.csv"), day);
    expect(rows[0]).toMatchObject({ batteriesTotal: -18, batteriesStandalone: null, batteriesHybrid: null });
    expect(missingOptional).toEqual(["batteriesStandalone", "batteriesHybrid"]);
  });

  it("parses rtm_forecast's full-date times and RA capacity", () => {
    const { rows, extraColumns } = parseOutlookCsv(RTM_FORECAST, fixture(day, "rtm_forecast.csv"), day);
    expect(rows).toHaveLength(288);
    const sixOhFive = rows.find((r) => r.t === "2022-09-07T01:05:00.000Z"); // 18:05 PDT
    expect(sixOhFive).toMatchObject({ raCapacity: 46012, reserveRequirement: 3374 });
    // Demand is read here too, for the day-level index; the app takes it from demand.csv.
    expect(sixOhFive?.demand).toBeGreaterThan(sixOhFive?.raCapacity ?? Infinity); // 2,322 MW over, as data-notes says
    expect(extraColumns).toContain("Net Demand");
  });
});

describe("live day (2026-12-15, fetched at 10:30 am)", () => {
  const day = "2026-12-15";

  it("keeps forecast-only rows for demand and stops actuals at now", () => {
    const { rows } = parseOutlookCsv(DEMAND, fixture(day, "demand.csv"), day);
    expect(rows).toHaveLength(288); // forecasts run all day
    const withActual = rows.filter((r) => r.demand !== null);
    expect(withActual.at(-1)!.t).toBe("2026-12-15T18:30:00.000Z"); // 10:30 PST
  });

  it("parses a partial fuel mix up to the latest interval", () => {
    const { rows } = parseOutlookCsv(FUEL_SOURCE, fixture(day, "fuelsource.csv"), day);
    expect(rows).toHaveLength(127);
    expect(rows.at(-1)).toMatchObject({ t: "2026-12-15T18:30:00.000Z", solar: 17669, batteries: -9830 });
  });

  it("reads the three-way battery split", () => {
    const { rows, missingOptional } = parseOutlookCsv(STORAGE, fixture(day, "storage.csv"), day);
    expect(missingOptional).toEqual([]);
    expect(rows.at(-1)).toMatchObject({ batteriesTotal: -9830, batteriesStandalone: -9036, batteriesHybrid: -793 });
  });
});

describe("daylight saving days", () => {
  it("spring forward: drops the blank 02:xx hour, 276 intervals", () => {
    const { rows } = parseOutlookCsv(FUEL_SOURCE, fixture("2022-03-13", "fuelsource.csv"), "2022-03-13");
    expect(rows).toHaveLength(276);
    const times = rows.map((r) => r.t);
    expect(times).toContain("2022-03-13T09:55:00.000Z"); // 01:55 PST
    expect(times).toContain("2022-03-13T10:00:00.000Z"); // 03:00 PDT
    expect(new Set(times).size).toBe(times.length);
  });

  it("fall back: 288 rows, unique UTC times, one hour missing", () => {
    const { rows } = parseOutlookCsv(FUEL_SOURCE, fixture("2022-11-06", "fuelsource.csv"), "2022-11-06");
    expect(rows).toHaveLength(288);
    const times = rows.map((r) => Date.parse(r.t));
    expect(new Set(times).size).toBe(288);
    // 01:55 PDT is 08:55Z, and the next row (02:00 PST) is 10:00Z: the repeated hour is missing.
    const gap = times.findIndex((t, i) => i > 0 && t - times[i - 1] > 5 * 60_000);
    expect(new Date(times[gap - 1]).toISOString()).toBe("2022-11-06T08:55:00.000Z");
    expect(new Date(times[gap]).toISOString()).toBe("2022-11-06T10:00:00.000Z");
  });
});

describe("an older day (2020-08-14)", () => {
  const day = "2020-08-14";

  it("matches headers regardless of case", () => {
    const { rows } = parseOutlookCsv(FUEL_SOURCE, fixture(day, "fuelsource.csv"), day);
    expect(rows).toHaveLength(288);
    expect(rows[0].naturalGas).not.toBeNull(); // "Natural gas" in 2020
    expect(rows[0].largeHydro).not.toBeNull(); // "Large hydro" in 2020
  });

  it("allows the missing net demand forecast", () => {
    const { rows, missingOptional } = parseOutlookCsv(NET_DEMAND, fixture(day, "netdemand.csv"), day);
    expect(rows).toHaveLength(288);
    expect(missingOptional).toEqual(["netDemandForecast"]);
  });
});

describe("bad input fails loudly", () => {
  const day = "2022-09-06";
  const good = fixture(day, "demand.csv");

  it("missing required column", () => {
    const renamed = good.replace("Current demand", "Actual demand");
    expect(() => parseOutlookCsv(DEMAND, renamed, day)).toThrow(/missing column "Current demand"/);
  });

  it("non-numeric cell", () => {
    const broken = good.replace(/^(00:05,)\d+/m, "$1n/a");
    expect(() => parseOutlookCsv(DEMAND, broken, day)).toThrow(OutlookParseError);
  });

  it("HTML instead of CSV", () => {
    expect(() => parseOutlookCsv(DEMAND, "<!DOCTYPE html><html>maintenance</html>", day)).toThrow(/first column/);
  });

  it("reports new columns instead of failing", () => {
    const [head, ...rest] = good.trim().split(/\r?\n/);
    const extra = [`${head},Something new`, ...rest.map((l) => `${l},`)].join("\n");
    const { extraColumns } = parseOutlookCsv(DEMAND, extra, day);
    expect(extraColumns).toContain("Something new");
  });
});

describe("stats.txt", () => {
  it("reads gridstatus and the peak record", () => {
    const stats = parseStats(fixture("2022-09-06", "stats.txt"));
    expect(stats.gridstatus).toEqual(["Normal"]);
    expect(stats.TodaysPeakDemand).toBe(52061);
    expect(stats.TodaysPeakDemandTS).toEqual({ day: "2022-09-06", time: "16:57" });
  });

  it("rejects non-JSON", () => {
    expect(() => parseStats("<html>")).toThrow(OutlookParseError);
  });
});
