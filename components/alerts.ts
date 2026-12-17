export { alertMeaning } from "@/lib/grid/alert-meaning";

/** Where alert times come from. Every section that shows one says so. */
export const alertSource = (mode: "live" | "replay") =>
  mode === "live" ? "CAISO alerts" : "CAISO Grid Emergencies History Report";
