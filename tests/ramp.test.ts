import { describe, expect, it } from "vitest";
import { eveningRamp } from "@/lib/grid/ramp";
import type { Interval } from "@/lib/grid/types";
import { at, storedDay } from "./helpers/days";

/** A day of net demand from a function of the Pacific hour (PDT, Sep 6, 2022). */
function synthetic(net: (hour: number) => number): Interval[] {
  const midnight = Date.parse("2022-09-06T07:00:00Z");
  return Array.from({ length: 288 }, (_, i) => {
    const v = net(i / 12);
    return { t: new Date(midnight + i * 300_000).toISOString(), netDemand: v, netDemandForecast: v } as Interval;
  });
}

describe("eveningRamp", () => {
  it("finds the steepest 3-hour rise starting at 3 pm or later", () => {
    // Flat, a big climb 6 to 8 am (ignored), then a smaller climb 4 to 7 pm.
    const iv = synthetic((h) => (h < 6 ? 10_000 : h < 8 ? 10_000 + (h - 6) * 5_000 : h < 16 ? 20_000 : h < 19 ? 20_000 + (h - 16) * 2_000 : 26_000));
    const ramp = eveningRamp(iv, "2022-09-07T06:55:00.000Z");
    expect(ramp).toEqual({ from: "2022-09-06T23:00:00.000Z", to: "2022-09-07T02:00:00.000Z", rise: 6_000, forecast: false });
  });

  it("is a forecast while the window ends after now", () => {
    const iv = synthetic((h) => (h < 16 ? 20_000 : h < 19 ? 20_000 + (h - 16) * 2_000 : 26_000));
    expect(eveningRamp(iv, "2022-09-06T19:00:00.000Z")?.forecast).toBe(true);
  });

  it("uses measured net demand up to now and the forecast after", () => {
    const asOf = "2022-09-07T00:00:00.000Z"; // 5 pm PDT
    // Measured 20,000 so far. The old forecast for the past said 26,000; from now on it says 23,000.
    const iv = synthetic(() => 20_000).map((i) => ({ ...i, netDemandForecast: i.t <= asOf ? 26_000 : 23_000 }));
    const ramp = eveningRamp(iv, asOf);
    expect(ramp?.rise).toBe(3_000);
    expect(ramp?.from).toBe("2022-09-06T22:00:00.000Z"); // 3 pm
    expect(ramp?.forecast).toBe(true);
  });

  it("is null when nothing is known after 3 pm (2020 has no net demand forecast)", () => {
    const { day } = storedDay("2020-08-14");
    expect(eveningRamp(day.intervals, at(day, "12:00"))).toBeNull();
    expect(eveningRamp(day.intervals, at(day, "23:55"))).not.toBeNull();
  });

  it("Sep 6, 2022: the ramp starts after 3 pm PT and rises", () => {
    const { day } = storedDay("2022-09-06");
    const ramp = eveningRamp(day.intervals, at(day, "12:00"));
    expect(ramp).not.toBeNull();
    expect(Date.parse(ramp!.from)).toBeGreaterThanOrEqual(Date.parse(at(day, "15:00")));
    expect(Date.parse(ramp!.to) - Date.parse(ramp!.from)).toBe(3 * 60 * 60_000);
    expect(ramp!.rise).toBeGreaterThan(0);
  });
});
