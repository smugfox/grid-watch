/**
 * stats.txt: a JSON snapshot behind Today's Outlook's headline numbers.
 * Many fields disagree with each other (see docs/data-notes.md), so we only
 * read the few we trust and check them against the CSVs.
 */
import { z } from "zod";
import { OutlookParseError } from "./parse";

/** "20220906165752" (Pacific wall-clock) to its parts. */
const stamp = z
  .string()
  .regex(/^\d{14}$/)
  .transform((s) => ({ day: `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`, time: `${s.slice(8, 10)}:${s.slice(10, 12)}` }));

export const statsSchema = z.object({
  gridstatus: z.array(z.string()).optional(),
  TodaysPeakDemand: z.number().optional(),
  TodaysPeakDemandTS: stamp.optional(),
  todayForecastPeakDemand: z.number().optional(),
  todayForecastPeakDemandTS: stamp.optional(),
  slotDate: z.string().optional(),
});

export type OutlookStats = z.infer<typeof statsSchema>;

export function parseStats(text: string): OutlookStats {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new OutlookParseError("stats", "not valid JSON");
  }
  const result = statsSchema.safeParse(json);
  if (!result.success) throw new OutlookParseError("stats", z.prettifyError(result.error));
  return result.data;
}
