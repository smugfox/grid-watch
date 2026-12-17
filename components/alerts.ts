import type { Alert } from "@/lib/grid/types";

const BY_LEVEL: Partial<Record<Alert["level"], string>> = {
  flex: "People asked to use less power",
  rmo: "Power plants asked to put off repairs",
  eea_watch: "A shortage is expected",
  eea_1: "All power is in use or spoken for",
  eea_2: "Emergency power called in",
  eea_3: "Not enough reserves, outages possible",
};

/** What an alert means in a few plain words. From CAISO's Emergency Notifications fact sheet, August 2023. */
export function alertMeaning(a: Alert): string | null {
  if (a.label === "Transmission Emergency") return "Trouble on the power lines";
  return BY_LEVEL[a.level] ?? null;
}

/** Where alert times come from. Every section that shows one says so. */
export const alertSource = (mode: "live" | "replay") =>
  mode === "live" ? "CAISO alerts" : "CAISO Grid Emergencies History Report";
