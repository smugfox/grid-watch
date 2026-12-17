import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { dayFromRtm } from "@/lib/grid/day-from-rtm";
import { DAY_INDEX, daysToWorkOut, worstLevel } from "@/lib/grid/day-index";
import { storedDay } from "./helpers/days";

describe("worstLevel", () => {
  it("Sep 6, 2022 with its alerts is an emergency", () => {
    const s = storedDay("2022-09-06");
    expect(worstLevel(s.day, s.alerts)).toBe("emergency");
  });

  it("from the numbers alone, Sep 6, 2022 is tight", () => {
    expect(worstLevel(storedDay("2022-09-06").day, [])).toBe("tight");
  });

  it("a normal day stays unmarked", () => {
    expect(worstLevel(storedDay("2025-07-23").day, [])).toBeNull();
  });
});

describe("dayFromRtm", () => {
  it("gives the same level as the full day, from one file", () => {
    const text = readFileSync(path.join(import.meta.dirname, "fixtures/outlook/2022-09-06/rtm_forecast.csv"), "utf8");
    const day = dayFromRtm("2022-09-06", text);
    expect(day.intervals).toHaveLength(288);
    expect(worstLevel(day, [])).toBe(worstLevel(storedDay("2022-09-06").day, []));
  });
});

describe("DAY_INDEX", () => {
  it("marks the stored stress days", () => {
    expect(DAY_INDEX.days["2022-09-06"]).toBe("emergency");
    expect(DAY_INDEX.days["2020-08-14"]).toBe("emergency");
    expect(DAY_INDEX.days["2025-07-23"]).toBeUndefined();
  });
});

describe("daysToWorkOut", () => {
  const index = { from: "2021-08-06", through: "2026-12-16", days: {} };

  it("lists only days after the index and before today", () => {
    expect(daysToWorkOut("2026-12", "2026-12-20", index)).toEqual(["2026-12-17", "2026-12-18", "2026-12-19"]);
  });

  it("is empty for a month the index covers, and for today", () => {
    expect(daysToWorkOut("2026-11", "2026-12-20", index)).toEqual([]);
    expect(daysToWorkOut("2026-12", "2026-12-17", index)).toEqual([]);
  });

  it("runs to the month's last day", () => {
    expect(daysToWorkOut("2027-02", "2027-03-05", index)).toHaveLength(28);
  });
});
