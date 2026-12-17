import { describe, expect, it } from "vitest";
import { alertsForDay, CURATED_ALERTS, isHistoryDate, otherChoice, REPLAY_DAYS } from "@/lib/grid/replay";

describe("curated alerts", () => {
  it("parses with unique ids and every alert sourced", () => {
    expect(CURATED_ALERTS.length).toBeGreaterThan(60);
    expect(new Set(CURATED_ALERTS.map((a) => a.id)).size).toBe(CURATED_ALERTS.length);
    expect(CURATED_ALERTS.every((a) => a.sourceUrl?.startsWith("https://"))).toBe(true);
  });

  it("every alert ends after it starts", () => {
    for (const a of CURATED_ALERTS) expect(Date.parse(a.end!), a.id).toBeGreaterThan(Date.parse(a.start));
  });

  it("stores the Sep 6, 2022 EEA 3 in UTC", () => {
    const eea3 = CURATED_ALERTS.find((a) => a.level === "eea_3" && a.start.startsWith("2022-09-07"));
    expect(eea3).toMatchObject({ label: "EEA 3", start: "2022-09-07T00:17:00.000Z", end: "2022-09-07T03:00:00.000Z" });
  });

  it("alertsForDay includes multi-day notices that overlap the day", () => {
    const aug16 = alertsForDay("2020-08-16").map((a) => a.label);
    expect(aug16).toContain("Restricted Maintenance Operations"); // Aug 14 to 17 RMO
    expect(aug16).toContain("Flex Alert");
  });
});

describe("replay days", () => {
  it("are unique and sorted", () => {
    const dates = REPLAY_DAYS.map((d) => d.date);
    expect(new Set(dates).size).toBe(dates.length);
    expect([...dates].sort()).toEqual(dates);
  });

  it("every stress day has at least one curated alert", () => {
    for (const d of REPLAY_DAYS.filter((x) => x.kind === "stress")) {
      expect(alertsForDay(d.date).length, d.date).toBeGreaterThan(0);
    }
  });

  it("no normal day has a curated alert", () => {
    for (const d of REPLAY_DAYS.filter((x) => x.kind === "normal")) {
      expect(alertsForDay(d.date), d.date).toEqual([]);
    }
  });

  it("has 30 normal days for calibration", () => {
    expect(REPLAY_DAYS.filter((d) => d.kind === "normal")).toHaveLength(30);
  });
});

describe("isHistoryDate", () => {
  it("takes real past days in CAISO's history, not today or later", () => {
    expect(isHistoryDate("2024-03-05", "2026-12-17")).toBe(true);
    expect(isHistoryDate("2018-04-10", "2026-12-17")).toBe(true);
    expect(isHistoryDate("2018-04-09", "2026-12-17")).toBe(false);
    expect(isHistoryDate("2026-12-16", "2026-12-17")).toBe(true);
    expect(isHistoryDate("2026-12-17", "2026-12-17")).toBe(false);
    expect(isHistoryDate("2026-12-18", "2026-12-17")).toBe(false);
  });

  it("rejects things that aren't dates", () => {
    for (const bad of ["2023-02-30", "2023-13-01", "20230101", "today", "../etc", "2023-1-01"]) {
      expect(isHistoryDate(bad, "2026-12-17")).toBe(false);
    }
  });
});

describe("day labels", () => {
  it("labels a calendar pick by its date", () => {
    expect(otherChoice("2024-03-05")).toEqual({ date: "2024-03-05", label: "Mar 5, 2024", kind: "other" });
  });
});
