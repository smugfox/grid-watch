import { formatPacificTime } from "@/lib/status";

const NBSP = " ";

/** -1917 -> "−1,917", with a real minus sign. */
export const num = (n: number) => `${n < 0 ? "−" : ""}${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
export const mw = (n: number) => `${num(n)}${NBSP}MW`;

/** Keeps "7,483 MW" and "9:00 pm PT" on one line. */
export const keepTogether = (s: string) =>
  s.replace(/ (MW|am PT|pm PT)/g, (_, unit: string) => `${NBSP}${unit.replace(" ", NBSP)}`);

/** "6:05 pm PT" */
export const time = (iso: string) => keepTogether(formatPacificTime(iso));

/** "4:00 to 9:00 pm PT", or "11:00 am to 9:00 pm PT". Adds dates when the window leaves the day of `start`. */
export function timeRange(start: string, end: string | null): string {
  if (!end) return `From ${time(start)}`;
  if (day(start) !== day(end)) return `${shortDay(start)}, ${time(start)} to ${shortDay(end)}, ${time(end)}`;
  const [from, half] = formatPacificTime(start).split(" ");
  const sameHalf = formatPacificTime(end).split(" ")[1] === half;
  if (from === "12:00" && half === "pm") return `noon to ${time(end)}`;
  return `${from}${sameHalf ? "" : NBSP + half} to ${time(end)}`;
}

const dayFormat = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium" });
const shortDayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  month: "short",
  day: "numeric",
});
/** "Sep 6, 2022" */
export const day = (iso: string) => dayFormat.format(new Date(iso));
const shortDay = (iso: string) => shortDayFormat.format(new Date(iso));

/** 52.3 -> "52%", 0.4 -> "under 1%" */
export const share = (part: number, total: number) => {
  const p = (part / total) * 100;
  return p > 0 && p < 1 ? "under 1%" : `${Math.round(p)}%`;
};
