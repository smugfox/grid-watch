/**
 * CAISO's Today's Outlook files use Pacific wall-clock times ("HH:MM") with
 * no date or offset. We store UTC. See docs/data-notes.md, "Time".
 */

export const PACIFIC = "America/Los_Angeles";

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: PACIFIC,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Pacific wall-clock for an instant, as "YYYY-MM-DD HH:MM". */
function pacificWallClock(d: Date): string {
  const p = Object.fromEntries(partsFormatter.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

/**
 * Pacific wall-clock to a UTC ISO string.
 * - Returns null for times that don't exist (spring-forward gap, 02:xx).
 * - For the repeated fall-back hour, returns the first occurrence (PDT).
 */
export function pacificToUtc(day: string, hhmm: string): string | null {
  if (!DAY_RE.test(day)) throw new Error(`Bad day "${day}", want YYYY-MM-DD`);
  if (!HHMM_RE.test(hhmm)) throw new Error(`Bad time "${hhmm}", want HH:MM (00:00 to 23:59)`);

  const want = `${day} ${hhmm}`;
  // Pacific is UTC-7 (PDT) or UTC-8 (PST). PDT first so fall-back picks the earlier instant.
  for (const offsetHours of [7, 8]) {
    const candidate = new Date(`${day}T${hhmm}:00.000Z`);
    candidate.setUTCHours(candidate.getUTCHours() + offsetHours);
    if (pacificWallClock(candidate) === want) return candidate.toISOString();
  }
  return null;
}

/** The Pacific calendar day ("YYYY-MM-DD") an instant falls on. */
export function pacificDate(d: Date): string {
  return pacificWallClock(d).slice(0, 10);
}

/** Calendar arithmetic on "YYYY-MM-DD", no time zones involved. */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** True on the day clocks fall back, when 01:xx happens twice. */
export function isFallBackDay(day: string): boolean {
  const first = pacificToUtc(day, "01:30");
  if (!first) return false;
  const oneHourLater = new Date(Date.parse(first) + 3600_000);
  return pacificWallClock(oneHourLater) === `${day} 01:30`;
}
