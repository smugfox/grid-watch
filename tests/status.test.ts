import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildDay, REPORT_NAMES, type ReportTexts } from "@/lib/grid/build-day";
import type { Alert, GridDay, Interval } from "@/lib/grid/types";
import { formatPacificTime, getStatus } from "@/lib/status";

function realDay(date: string): GridDay {
  const texts = Object.fromEntries(
    REPORT_NAMES.map((r) => {
      const file = path.join(import.meta.dirname, "fixtures/outlook", date, `${r}.csv`);
      return [r, existsSync(file) ? readFileSync(file, "utf8") : null];
    }),
  ) as ReportTexts;
  return buildDay(date, texts).day;
}

/** A small synthetic day: four intervals starting 16:00 PDT. */
function day(over: Partial<Interval>[]): GridDay {
  const base = Date.parse("2022-09-06T23:00:00Z");
  const intervals = over.map((o, i) => ({
    t: new Date(base + i * 300_000).toISOString(),
    demand: 40_000,
    demandForecastDA: 40_000,
    demandForecastHA: 40_000,
    netDemand: 30_000,
    netDemandForecast: 30_000,
    demandResponse: null,
    raCapacity: 50_000,
    netRaCapacity: 45_000,
    reserveRequirement: 3_000,
    fuel: {} as Interval["fuel"],
    co2: {} as Interval["co2"],
    co2Total: null,
    ...o,
  }));
  return { date: "2022-09-06", intervals, source: "outlook", dstGap: false, missingReports: [] };
}

const alert = (level: Alert["level"], label: string, start: string, end: string | null): Alert => ({
  id: label,
  level,
  label,
  start,
  end,
  source: "curated",
});

describe("formatPacificTime", () => {
  it("labels Pacific time", () => {
    expect(formatPacificTime("2022-09-07T01:05:00.000Z")).toBe("6:05 pm PT");
    expect(formatPacificTime("2026-12-15T18:30:00.000Z")).toBe("10:30 am PT");
  });
});

describe("getStatus", () => {
  const now = "2022-09-06T23:05:00.000Z"; // 16:05 PDT, second interval

  it("normal: states the margin and the forecast peak", () => {
    const s = getStatus(day([{}, {}, { demandForecastHA: 42_000 }, {}]), [], now);
    expect(s.level).toBe("normal");
    expect(s.reason).toBe("Demand is 10,000 MW below forecast capacity, with a forecast peak of 42,000 MW at 4:10 pm PT.");
    expect(s.headroom).toBe(10_000);
  });

  it("tight: margin now below the reserve requirement", () => {
    const s = getStatus(day([{}, { demand: 48_000 }, {}, {}]), [], now);
    expect(s.level).toBe("tight");
    expect(s.reason).toBe("Demand is 2,000 MW below forecast capacity, less than the 3,000 MW reserve requirement.");
  });

  it("tight: margin forecast to drop below reserves later today", () => {
    const s = getStatus(day([{}, {}, {}, { demandForecastHA: 49_000 }]), [], now);
    expect(s.level).toBe("tight");
    expect(s.reason).toBe("The margin is forecast to fall to 1,000 MW at 4:15 pm PT, less than the 3,000 MW reserve requirement.");
    expect(s.tightestAt).toBe("2022-09-06T23:15:00.000Z");
  });

  it("normal with a warning: shortfall forecast more than 2 hours out", () => {
    const intervals = Array.from({ length: 40 }, () => ({}) as Partial<Interval>);
    intervals[39] = { demandForecastHA: 49_000 }; // 39 x 5 min = 3h15m after 16:00
    const s = getStatus(day(intervals), [], now);
    expect(s.level).toBe("normal");
    expect(s.reason).toBe("Demand is 10,000 MW below forecast capacity, but the margin is forecast to fall below reserves at 7:15 pm PT.");
  });

  it("tight: a Flex Alert in effect, even with a wide margin", () => {
    const flex = alert("flex", "Flex Alert", "2022-09-06T23:00:00.000Z", "2022-09-07T04:00:00.000Z");
    const s = getStatus(day([{}, {}, {}, {}]), [flex], now);
    expect(s.level).toBe("tight");
    expect(s.reason).toBe("Flex Alert in effect until 9:00 pm PT. Demand is 10,000 MW below forecast capacity.");
  });

  it("emergency: an EEA in effect outranks everything", () => {
    const eea3 = alert("eea_3", "EEA 3", "2022-09-06T23:00:00.000Z", "2022-09-07T03:00:00.000Z");
    const flex = alert("flex", "Flex Alert", "2022-09-06T23:00:00.000Z", "2022-09-07T04:00:00.000Z");
    const s = getStatus(day([{}, { demand: 52_000 }, {}, {}]), [flex, eea3], now);
    expect(s.level).toBe("emergency");
    expect(s.reason).toBe(
      "EEA 3 in effect until 8:00 pm PT. Demand is 2,000 MW above forecast capacity, less than the 3,000 MW reserve requirement.",
    );
    expect(s.activeAlerts.map((a) => a.label)).toEqual(["EEA 3", "Flex Alert"]);
  });

  it("splits the reason into cause and detail", () => {
    const flex = alert("flex", "Flex Alert", "2022-09-06T23:00:00.000Z", "2022-09-07T04:00:00.000Z");
    const s = getStatus(day([{}, {}, {}, {}]), [flex], now);
    expect(s.reasonParts).toEqual({
      cause: "Flex Alert in effect until 9:00 pm PT.",
      detail: "Demand is 10,000 MW below forecast capacity.",
      late: null,
    });
    const plain = getStatus(day([{}, { demand: 48_000 }, {}, {}]), [], now);
    expect(plain.reasonParts).toEqual({ cause: plain.reason, detail: null, late: null });
  });

  it("an alert names a forecast shortfall instead of the margin now", () => {
    const flex = alert("flex", "Flex Alert", "2022-09-06T23:00:00.000Z", "2022-09-07T04:00:00.000Z");
    const s = getStatus(day([{}, {}, {}, { demandForecastHA: 49_000 }]), [flex], now);
    expect(s.reason).toBe(
      "Flex Alert in effect until 9:00 pm PT. The margin is forecast to fall to 1,000 MW at 4:15 pm PT, less than the 3,000 MW reserve requirement.",
    );
  });

  it("a higher EEA replaces lower ones and the watch, but not the Flex Alert", () => {
    const start = "2022-09-06T22:00:00.000Z";
    const end = "2022-09-07T04:00:00.000Z";
    const alerts = [
      alert("eea_watch", "EEA Watch", start, end),
      alert("eea_1", "EEA 1", start, end),
      alert("eea_3", "EEA 3", start, end),
      alert("eea_2", "EEA 2", start, end),
      alert("flex", "Flex Alert", start, end),
    ];
    expect(getStatus(day([{}, {}, {}, {}]), alerts, now).activeAlerts.map((a) => a.label)).toEqual(["EEA 3", "Flex Alert"]);
  });

  it("ignores alerts that haven't started or have ended", () => {
    const later = alert("eea_1", "EEA 1", "2022-09-07T00:00:00.000Z", "2022-09-07T03:00:00.000Z");
    const earlier = alert("flex", "Flex Alert", "2022-09-06T20:00:00.000Z", "2022-09-06T22:00:00.000Z");
    expect(getStatus(day([{}, {}, {}, {}]), [later, earlier], now).level).toBe("normal");
  });

  it("other alerts are listed but don't escalate", () => {
    const te = alert("other", "Transmission Emergency", "2022-09-06T20:00:00.000Z", null);
    const s = getStatus(day([{}, {}, {}, {}]), [te], now);
    expect(s.level).toBe("normal");
    expect(s.activeAlerts).toHaveLength(1);
  });

  it("delayed: no demand data", () => {
    const s = getStatus(day([{ demand: null }, { demand: null }]), [], now);
    expect(s.level).toBe("delayed");
    expect(s.reason).toBe("No demand data from CAISO yet today.");
  });

  it("delayed: latest data is more than 15 minutes old", () => {
    const s = getStatus(day([{}, {}, {}, {}]), [], "2022-09-06T23:40:00.000Z");
    expect(s.level).toBe("delayed");
    expect(s.reason).toBe("CAISO data is 25 minutes behind. Last update 4:15 pm PT.");
  });

  it("not delayed at 18 minutes: readings arrive about 12 minutes old", () => {
    const s = getStatus(day([{}, {}, {}, {}]), [], "2022-09-06T23:33:00.000Z"); // latest 4:15, now 4:33
    expect(s.dataDelayed).toBe(false);
    expect(s.level).not.toBe("delayed");
  });

  it("still escalates on alerts when data is late", () => {
    const eea = alert("eea_2", "EEA 2", "2022-09-06T23:00:00.000Z", "2022-09-07T04:00:00.000Z");
    const s = getStatus(day([{}, {}, {}, {}]), [eea], "2022-09-06T23:40:00.000Z");
    expect(s.level).toBe("emergency");
    expect(s.dataDelayed).toBe(true);
    expect(s.reasonParts.late).toBe("Data is 25 minutes late.");
    expect(s.reason).toMatch(/ Data is 25 minutes late\.$/);
  });

  it("no capacity forecast: says so instead of guessing", () => {
    const s = getStatus(day([{ raCapacity: null }, { raCapacity: null }]), [], now);
    expect(s.level).toBe("normal");
    expect(s.reason).toBe("No capacity forecast for this day, so status comes from CAISO alerts only.");
  });
});

describe("getStatus on real days", () => {
  it("Sep 6, 2022 at 6:05 pm, without alerts, is tight from the numbers alone", () => {
    const s = getStatus(realDay("2022-09-06"), [], "2022-09-07T01:05:00.000Z");
    expect(s.level).toBe("tight");
    expect(s.headroom).toBe(-2322);
    expect(s.reason).toMatch(/^Demand is 2,322 MW above forecast capacity/);
  });

  it("Dec 15, 2026 at 10:30 am is normal", () => {
    const s = getStatus(realDay("2026-12-15"), [], "2026-12-15T18:30:00.000Z");
    expect(s.level).toBe("normal");
  });
});
