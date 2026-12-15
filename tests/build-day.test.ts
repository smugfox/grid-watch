import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildDay, latestActual, REPORT_NAMES, type ReportTexts } from "@/lib/grid/build-day";

function texts(day: string): ReportTexts {
  return Object.fromEntries(
    REPORT_NAMES.map((r) => {
      const file = path.join(import.meta.dirname, "fixtures/outlook", day, `${r}.csv`);
      return [r, existsSync(file) ? readFileSync(file, "utf8") : null];
    }),
  ) as ReportTexts;
}

describe("buildDay", () => {
  it("merges a full past day into 288 intervals", () => {
    const { day, problems } = buildDay("2022-09-06", texts("2022-09-06"));
    expect(problems).toEqual([]);
    expect(day.missingReports).toEqual([]);
    expect(day.intervals).toHaveLength(288);
    expect(day.dstGap).toBe(false);

    const sixOhFive = day.intervals.find((iv) => iv.t === "2022-09-07T01:05:00.000Z")!;
    expect(sixOhFive.demand).toBe(48334);
    expect(sixOhFive.raCapacity).toBe(46012);
    expect(sixOhFive.fuel.naturalGas).not.toBeNull();
    expect(sixOhFive.co2Total).toBe(
      Object.values(sixOhFive.co2).reduce<number>((a, b) => a + (b ?? 0), 0),
    );
  });

  it("keeps going when a report is missing (2020 has no rtm_forecast)", () => {
    const { day, problems } = buildDay("2020-08-14", texts("2020-08-14"));
    expect(problems).toEqual([]);
    expect(day.missingReports).toEqual(["rtm_forecast"]);
    expect(day.intervals).toHaveLength(288);
    expect(day.intervals.every((iv) => iv.raCapacity === null)).toBe(true);
    expect(day.intervals[0].demand).not.toBeNull();
  });

  it("turns a broken report into a problem, not a crash", () => {
    const t = texts("2022-09-06");
    t.fuelsource = "<html>Service unavailable</html>";
    const { day, problems } = buildDay("2022-09-06", t);
    expect(problems).toHaveLength(1);
    expect(problems[0].message).toMatch(/^fuelsource\.csv/);
    expect(day.missingReports).toEqual(["fuelsource"]);
    expect(day.intervals[0].demand).toBe(34372);
    expect(day.intervals[0].fuel.solar).toBeNull();
    expect(day.intervals[0].fuel.batteries).toBe(-18); // still filled from storage.csv
  });

  it("finds now on a live day", () => {
    const { day } = buildDay("2026-12-15", texts("2026-12-15"));
    expect(day.intervals).toHaveLength(288); // forecasts cover the whole day
    expect(latestActual(day)?.t).toBe("2026-12-15T18:30:00.000Z");
  });

  it("flags the fall-back day", () => {
    expect(buildDay("2022-11-06", texts("2022-11-06")).day.dstGap).toBe(true);
  });
});
