import { describe, expect, it } from "vitest";
import { addDays, isFallBackDay, pacificDate, pacificToUtc } from "@/lib/caiso/time";

describe("pacificToUtc", () => {
  it("converts a summer (PDT, UTC-7) time", () => {
    expect(pacificToUtc("2022-09-06", "16:55")).toBe("2022-09-06T23:55:00.000Z");
  });

  it("converts a winter (PST, UTC-8) time", () => {
    expect(pacificToUtc("2026-12-15", "10:30")).toBe("2026-12-15T18:30:00.000Z");
  });

  it("converts midnight at the start of the day", () => {
    expect(pacificToUtc("2022-09-06", "00:00")).toBe("2022-09-06T07:00:00.000Z");
  });

  it("returns null inside the spring-forward gap", () => {
    expect(pacificToUtc("2022-03-13", "02:00")).toBeNull();
    expect(pacificToUtc("2022-03-13", "02:55")).toBeNull();
  });

  it("handles both sides of the spring-forward gap", () => {
    expect(pacificToUtc("2022-03-13", "01:55")).toBe("2022-03-13T09:55:00.000Z"); // PST
    expect(pacificToUtc("2022-03-13", "03:00")).toBe("2022-03-13T10:00:00.000Z"); // PDT
  });

  it("maps the repeated fall-back hour to its first (PDT) occurrence", () => {
    expect(pacificToUtc("2022-11-06", "01:30")).toBe("2022-11-06T08:30:00.000Z");
    expect(pacificToUtc("2022-11-06", "02:00")).toBe("2022-11-06T10:00:00.000Z"); // PST
  });

  it("rejects malformed input", () => {
    expect(() => pacificToUtc("2022-9-6", "16:55")).toThrow();
    expect(() => pacificToUtc("2022-09-06", "4:55pm")).toThrow();
    expect(() => pacificToUtc("2022-09-06", "24:30")).toThrow();
  });
});

describe("helpers", () => {
  it("addDays rolls over months and years", () => {
    expect(addDays("2022-09-30", 1)).toBe("2022-10-01");
    expect(addDays("2022-12-31", 1)).toBe("2023-01-01");
  });

  it("pacificDate gives the Pacific calendar day for an instant", () => {
    expect(pacificDate(new Date("2026-12-16T03:00:00Z"))).toBe("2026-12-15"); // 7 pm PST
    expect(pacificDate(new Date("2026-12-16T09:00:00Z"))).toBe("2026-12-16");
  });

  it("isFallBackDay finds the November DST change only", () => {
    expect(isFallBackDay("2022-11-06")).toBe(true);
    expect(isFallBackDay("2022-03-13")).toBe(false);
    expect(isFallBackDay("2022-09-06")).toBe(false);
  });
});
