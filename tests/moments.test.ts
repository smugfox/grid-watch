import { describe, expect, it } from "vitest";
import { dayLevels, getMoments } from "@/lib/grid/moments";
import type { Alert } from "@/lib/grid/types";
import { at, storedDay } from "./helpers/days";

const sep6 = storedDay("2022-09-06");

describe("getMoments", () => {
  it("Sep 6, 2022 at 7 pm: alerts, level changes and capacity, oldest first", () => {
    const now = at(sep6.day, "19:00");
    const m = getMoments(sep6.day, sep6.alerts, now);
    const texts = m.map((x) => x.text);
    expect(texts).toContain("Demand passed forecast capacity");
    expect(texts).toContain("EEA 3 started");
    expect(m.some((x) => x.text === "Level changed to" && x.level === "emergency")).toBe(true);
    expect(m.find((x) => x.text === "EEA 3 started")?.note).toBe("Not enough reserves, outages possible");
    const times = m.map((x) => Date.parse(x.t));
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  it("never returns anything after now, even given the whole day", () => {
    for (const hhmm of ["06:00", "12:00", "16:00", "17:30", "19:45", "23:55"]) {
      const now = at(sep6.day, hhmm);
      for (const x of getMoments(sep6.day, sep6.alerts, now)) expect(Date.parse(x.t)).toBeLessThanOrEqual(Date.parse(now));
    }
  });

  it("leaves out upcoming alerts and alerts that haven't ended yet", () => {
    const now = at(sep6.day, "12:00");
    const upcoming: Alert = { id: "u", level: "flex", label: "Flex Alert", start: at(sep6.day, "16:00"), end: at(sep6.day, "21:00"), source: "caiso-alerts-api" };
    const running: Alert = { ...upcoming, id: "r", start: at(sep6.day, "11:00"), end: at(sep6.day, "21:00") };
    const texts = getMoments(sep6.day, [upcoming, running], now, []).map((x) => x.text);
    expect(texts.filter((t) => t === "Flex Alert started")).toHaveLength(1);
    expect(texts).not.toContain("Flex Alert ended");
  });

  it("skips an extreme the latest reading is still setting", () => {
    const now = at(sep6.day, "16:55"); // demand is still climbing to its peak
    const texts = getMoments(sep6.day, [], now, []).map((x) => x.text);
    expect(texts).not.toContain("Highest demand so far");
  });

  it("nothing before the first reading", () => {
    expect(getMoments(sep6.day, sep6.alerts, "2022-09-06T06:00:00.000Z")).toEqual([]);
  });
});

describe("dayLevels", () => {
  it("Sep 6, 2022 goes tight, then emergency, then back", () => {
    const { stretches, changes } = dayLevels(sep6.day, sep6.alerts);
    const levels = stretches.map((s) => s.level);
    expect(levels[0]).toBe("normal");
    expect(levels).toContain("tight");
    expect(levels).toContain("emergency");
    expect(levels.indexOf("tight")).toBeLessThan(levels.indexOf("emergency"));
    expect(changes).toHaveLength(stretches.length - 1);
    // Stretches cover the readings without gaps.
    for (let i = 1; i < stretches.length; i++) expect(stretches[i].from).toBe(stretches[i - 1].to);
  });

  it("a normal day stays normal", () => {
    const { stretches } = dayLevels(storedDay("2025-07-23").day, []);
    expect(stretches.map((s) => s.level)).toEqual(["normal"]);
  });
});
