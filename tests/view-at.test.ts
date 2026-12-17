import { describe, expect, it } from "vitest";
import { todayChoice } from "@/lib/grid/replay";
import { lastReading, liveView, openingMoment, viewAt } from "@/lib/grid/view-at";
import { getStatus } from "@/lib/status";
import { ACTUAL_KEYS, at, storedDay } from "./helpers/days";

const DAYS = ["2022-09-06", "2020-08-14"];
const TIMES = ["00:00", "08:05", "14:30", "16:00", "17:35", "18:50", "19:55", "23:55"];

describe("viewAt never shows the future", () => {
  for (const date of DAYS) {
    const stored = storedDay(date);
    for (const hhmm of TIMES) {
      it(`${date} at ${hhmm}`, () => {
        const now = at(stored.day, hhmm);
        const nowMs = Date.parse(now);
        const view = viewAt(stored, now, "replay");
        stored.day.intervals.forEach((iv, i) => {
          const shown = view.day.intervals[i];
          if (Date.parse(iv.t) <= nowMs) {
            expect(shown).toBe(iv); // passed through, not copied
          } else {
            for (const k of ACTUAL_KEYS) expect(shown[k]).toBeNull();
            expect(Object.values(shown.fuel).every((v) => v === null)).toBe(true);
            expect(Object.values(shown.co2).every((v) => v === null)).toBe(true);
            // Forecasts stay: they were known in advance.
            expect(shown.demandForecastDA).toBe(iv.demandForecastDA);
          }
        });
        for (const a of view.alerts) expect(Date.parse(a.start)).toBeLessThanOrEqual(nowMs);
        for (const m of view.moments) expect(Date.parse(m.t)).toBeLessThanOrEqual(nowMs);
        expect(view.status.asOf === null || Date.parse(view.status.asOf) <= nowMs).toBe(true);
        expect(view.alertsInDay).toBe(stored.alerts.length);
      });
    }
  }

  it("late data: readings stop lateBy minutes before now, and status says delayed", () => {
    const stored = storedDay("2025-07-23");
    const now = at(stored.day, "15:00");
    const view = viewAt(stored, now, "live", { lateBy: 25 });
    expect(view.status.level).toBe("delayed");
    expect(view.status.asOf).toBe(at(stored.day, "14:35"));
  });
});

describe("liveView", () => {
  const stored = storedDay("2022-09-06");
  const now = at(stored.day, "17:30");
  const today = viewAt(stored, now, "live").day; // what the live API would hold at 5:30 pm

  it("works status out again against the clock", () => {
    const view = liveView({ day: today, alerts: { current: stored.alerts.filter((a) => a.start <= now), upcoming: [] } }, now);
    expect(view.mode).toBe("live");
    expect(view.status).toEqual(getStatus(today, view.alerts, now));
    expect(view.status.level).toBe("emergency");
    const later = liveView({ day: today, alerts: null }, at(stored.day, "18:00"));
    expect(later.status.level).toBe("delayed");
    expect(later.alerts).toEqual([]);
    expect(later.alertsMissing).toBe(true);
    expect(view.alertsMissing).toBe(false);
  });

  it("lists active alerts first, then upcoming ones, and logs only what has started", () => {
    const upcoming = { id: "x", level: "flex" as const, label: "Flex Alert", start: at(stored.day, "20:00"), end: null, source: "caiso-alerts-api" as const };
    const active = stored.alerts.filter((a) => a.start <= now && (a.end === null || a.end > now));
    const view = liveView({ day: today, alerts: { current: active, upcoming: [upcoming] } }, now);
    expect(view.alerts.at(-1)).toBe(upcoming);
    expect(view.alerts[0].level).toBe("eea_3");
    expect(view.moments.some((m) => m.t === upcoming.start)).toBe(false);
  });
});

describe("today so far", () => {
  const stored = storedDay("2022-09-06");
  // As the live API would hold it at 10:00 am: readings stop there.
  const morning = { day: viewAt(stored, at(stored.day, "10:00"), "live").day, alerts: [] };

  it("stops at the latest reading", () => {
    expect(new Date(lastReading(morning)).toISOString()).toBe(at(stored.day, "10:00"));
    expect(new Date(lastReading(stored)).toISOString()).toBe(at(stored.day, "23:55"));
  });

  it("never opens after the latest reading", () => {
    expect(openingMoment(morning)).toBe(lastReading(morning)); // noon hasn't come yet
    expect(new Date(openingMoment({ ...stored, alerts: [] })).toISOString()).toBe(at(stored.day, "12:00"));
  });

  it("is labeled like the stored days", () => {
    expect(todayChoice("2026-12-17")).toEqual({ date: "2026-12-17", label: "Dec 17, 2026: today so far", kind: "today" });
  });
});
