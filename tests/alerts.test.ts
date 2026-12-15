import { describe, expect, it } from "vitest";
import { alertLevel, parseActiveEvents } from "@/lib/caiso/alerts";

describe("alertLevel", () => {
  it.each([
    ["Flex Alert", "flex"],
    ["EEA Watch", "eea_watch"],
    ["Energy Emergency Alert Watch", "eea_watch"],
    ["EEA 1", "eea_1"],
    ["EEA 2", "eea_2"],
    ["EEA 3", "eea_3"],
    ["Energy Emergency Alert 3", "eea_3"],
    ["Stage 3 Emergency", "eea_3"],
    ["Restricted Maintenance Operations", "rmo"],
    ["RMO", "rmo"],
    ["Transmission Emergency", "other"],
  ])("%s -> %s", (type, level) => {
    expect(alertLevel(type)).toBe(level);
  });
});

describe("parseActiveEvents", () => {
  it("parses the real empty response from Dec 15, 2026", () => {
    const json = { CurrentEventsCount: 0, UpcommingEventsCount: 0, InEffectEventsCount: 0, CurrentEvents: [], UpcomingEvents: [] };
    expect(parseActiveEvents(json)).toEqual({ current: [], upcoming: [] });
  });

  it("converts Pacific times to UTC and keeps CAISO's wording", () => {
    const json = {
      CurrentEventsCount: 1,
      UpcommingEventsCount: 0,
      InEffectEventsCount: 1,
      CurrentEvents: [
        {
          EventId: 123,
          EventType: "EEA 3",
          EventTypeColor: "#c00",
          StartDateTime_PT: "2022-09-06T17:17:00",
          EndDateTime_PT: "2022-09-06T20:00:00",
          InEffect: true,
          EventMessages: [{ Title: "EEA 3", Message: "Rotating outages possible. Conserve now." }],
        },
      ],
      UpcomingEvents: [],
    };
    const { current } = parseActiveEvents(json);
    expect(current[0]).toEqual({
      id: "caiso-123",
      level: "eea_3",
      label: "EEA 3",
      start: "2022-09-07T00:17:00.000Z",
      end: "2022-09-07T03:00:00.000Z",
      source: "caiso-alerts-api",
      messages: ["Rotating outages possible. Conserve now."],
    });
  });

  it("rejects a changed response shape", () => {
    expect(() => parseActiveEvents({ events: [] })).toThrow();
  });
});
