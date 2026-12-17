import type { Status } from "@/lib/status";

export type { Moment, Stretch, View } from "@/lib/grid/view";

/** EEA 2 and 3 turn the whole screen red. EEA 1 only fills the flag. */
export function fillsScreen(status: Status): boolean {
  const top = status.activeAlerts[0]?.level;
  return status.level === "emergency" && (top === "eea_2" || top === "eea_3");
}

/** Which of CAISO's three emergency steps is in effect (EEA 1, 2 or 3), or null outside an emergency. */
export function emergencyStep(status: Status): 1 | 2 | 3 | null {
  if (status.level !== "emergency") return null;
  const top = status.activeAlerts[0]?.level;
  return top === "eea_3" ? 3 : top === "eea_2" ? 2 : top === "eea_1" ? 1 : null;
}

/** "Emergency, step 1 of 3", so a flag filled red at EEA 1 reads as the first of three steps. */
export function levelWords(status: Status, words: Record<Status["level"], string>): string {
  const step = emergencyStep(status);
  return step ? `${words.emergency}, step ${step} of 3` : words[status.level];
}

