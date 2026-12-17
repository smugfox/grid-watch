import type { Status } from "@/lib/status";

export type { Moment, Stretch, View } from "@/lib/grid/view";

/** EEA 2 and 3 turn the whole screen red. EEA 1 only fills the flag. */
export function fillsScreen(status: Status): boolean {
  const top = status.activeAlerts[0]?.level;
  return status.level === "emergency" && (top === "eea_2" || top === "eea_3");
}
