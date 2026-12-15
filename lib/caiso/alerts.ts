/**
 * CAISO's live grid status API, the one Today's Outlook uses
 * (found in www.caiso.com/theme/js/outlook/outlook.js).
 */
import { z } from "zod";
import type { Alert, AlertLevel } from "../grid/types";
import { pacificToUtc } from "./time";

export const ALERTS_URL = "https://wwwmobile.caiso.com/TodaysOutlookApi/api/EmergencyNotices/v2/ActiveEvents";

/** "2022-09-06T17:17:00" in Pacific wall-clock to UTC ISO. */
const pacificDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/)
  .transform((s, ctx) => {
    const utc = pacificToUtc(s.slice(0, 10), s.slice(11, 16));
    if (!utc) {
      ctx.addIssue({ code: "custom", message: `time ${s} doesn't exist in Pacific time` });
      return z.NEVER;
    }
    return utc;
  });

const eventSchema = z.object({
  EventId: z.union([z.string(), z.number()]).transform(String),
  EventType: z.string().min(1),
  StartDateTime_PT: pacificDateTime,
  EndDateTime_PT: pacificDateTime.nullish(),
  InEffect: z.boolean().optional(),
  EventMessages: z.unknown().optional(),
});

export const activeEventsSchema = z.object({
  CurrentEventsCount: z.number(),
  InEffectEventsCount: z.number(),
  UpcommingEventsCount: z.number(), // CAISO's spelling
  CurrentEvents: z.array(eventSchema),
  UpcomingEvents: z.array(eventSchema),
});

/** Map CAISO's event wording to our levels. Unknown types stay visible as "other". */
export function alertLevel(eventType: string): AlertLevel {
  const t = eventType.toLowerCase();
  if (/\beea\s*3\b|energy emergency alert\s*3|stage\s*3/.test(t)) return "eea_3";
  if (/\beea\s*2\b|energy emergency alert\s*2|stage\s*2/.test(t)) return "eea_2";
  if (/\beea\s*1\b|energy emergency alert\s*1|stage\s*1/.test(t)) return "eea_1";
  if (/eea\s*watch|energy emergency alert watch/.test(t)) return "eea_watch";
  if (/flex\s*alert/.test(t)) return "flex";
  if (/restricted maintenance|\brmo\b/.test(t)) return "rmo";
  return "other";
}

/** Pull readable text out of EventMessages, whatever shape CAISO sends. */
function messageText(messages: unknown): string[] {
  if (!Array.isArray(messages)) return [];
  return messages
    .map((m) => {
      if (typeof m === "string") return m;
      if (m && typeof m === "object") {
        const strings = Object.values(m).filter((v): v is string => typeof v === "string");
        return strings.sort((a, b) => b.length - a.length)[0] ?? "";
      }
      return "";
    })
    .map((s) => s.trim())
    .filter(Boolean);
}

export type LiveAlerts = { current: Alert[]; upcoming: Alert[] };

export function parseActiveEvents(json: unknown): LiveAlerts {
  const data = activeEventsSchema.parse(json);
  const toAlert = (e: z.infer<typeof eventSchema>): Alert => ({
    id: `caiso-${e.EventId}`,
    level: alertLevel(e.EventType),
    label: e.EventType.trim(),
    start: e.StartDateTime_PT,
    end: e.EndDateTime_PT ?? null,
    source: "caiso-alerts-api",
    messages: messageText(e.EventMessages),
  });
  return { current: data.CurrentEvents.map(toAlert), upcoming: data.UpcomingEvents.map(toAlert) };
}
