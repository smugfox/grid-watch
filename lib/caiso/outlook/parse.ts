/**
 * Generic Today's Outlook CSV parser. Validates headers and cells with Zod,
 * converts Pacific wall-clock to UTC, and keeps only rows for the given day.
 */
import Papa from "papaparse";
import { z } from "zod";
import { addDays, pacificToUtc } from "../time";
import type { ReportDef } from "./reports";

export class OutlookParseError extends Error {
  constructor(
    readonly report: string,
    message: string,
  ) {
    super(`${report}.csv: ${message}`);
    this.name = "OutlookParseError";
  }
}

/** Blank cell to null, otherwise a finite number. */
const cell = z.string().transform((s, ctx): number | null => {
  const v = s.trim();
  if (v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n)) {
    ctx.addIssue({ code: "custom", message: "not a number" });
    return z.NEVER;
  }
  return n;
});

const hhmm = z.string().trim().regex(/^\d{1,2}:\d{2}$/);
const datetime = z
  .string()
  .trim()
  .regex(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{1,2}:\d{2})$/);

export type ParsedRow<K extends string> = { t: string } & Record<K, number | null>;
export type ParsedReport<K extends string> = {
  report: string;
  rows: ParsedRow<K>[];
  /** Columns in the file we don't map. A change here is an early warning. */
  extraColumns: string[];
  /** Optional columns this file didn't have. */
  missingOptional: K[];
};

const pad = (t: string) => t.padStart(5, "0");

/**
 * @param day Pacific calendar day the file belongs to ("YYYY-MM-DD").
 */
export function parseOutlookCsv<D extends ReportDef>(
  def: D,
  text: string,
  day: string,
): ParsedReport<Extract<keyof D["columns"], string>> {
  type K = Extract<keyof D["columns"], string>;
  const { data, errors } = Papa.parse<string[]>(text.trim(), { delimiter: ",", skipEmptyLines: true });
  if (errors.length) throw new OutlookParseError(def.report, `CSV error: ${errors[0].message}`);
  const [header, ...body] = data;
  if (!header || header[0]?.trim() !== "Time") {
    throw new OutlookParseError(def.report, `first column should be "Time", got "${header?.[0]}"`);
  }
  const names = header.map((h) => h.trim());
  // CAISO changes capitalization between years ("Natural gas" in 2020, "Natural Gas" in 2022).
  const folded = names.map((n) => n.toLowerCase());

  // Resolve each column to an index by header name.
  const index = {} as Record<K, number>;
  const missingOptional: K[] = [];
  for (const [key, colDef] of Object.entries(def.columns) as [K, ReportDef["columns"][string]][]) {
    const i = folded.findIndex((n) => colDef.headers.some((h) => h.toLowerCase() === n));
    if (i === -1) {
      if (!colDef.optional) {
        throw new OutlookParseError(def.report, `missing column "${colDef.headers[0]}" (have: ${names.join(", ")})`);
      }
      missingOptional.push(key);
    } else {
      index[key] = i;
    }
  }
  const used = new Set(Object.values(index) as number[]);
  const extraColumns = names.filter((n, i) => i > 0 && !used.has(i));

  const rows: ParsedRow<K>[] = [];
  let currentDay = day;
  let prevMinutes = -1;
  const nextDay = addDays(day, 1);

  body.forEach((raw, r) => {
    const where = `row ${r + 2}`;
    let rowDay: string;
    let time: string;

    if (def.time === "hhmm") {
      const t = hhmm.safeParse(raw[0]);
      if (!t.success) throw new OutlookParseError(def.report, `${where}: bad Time "${raw[0]}"`);
      time = pad(t.data);
      const minutes = Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
      // Times only go forward; a step back (the trailing 00:00) is the next day.
      if (minutes < prevMinutes) currentDay = nextDay;
      prevMinutes = minutes;
      rowDay = currentDay;
    } else {
      const m = datetime.safeParse(raw[0]);
      if (!m.success) throw new OutlookParseError(def.report, `${where}: bad Time "${raw[0]}"`);
      const [, mm, dd, yyyy, t] = m.data.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{1,2}:\d{2})$/)!;
      rowDay = `${yyyy}-${mm}-${dd}`;
      time = pad(t);
    }

    // Keep the requested day only (drops the trailing next-day 00:00 row).
    if (rowDay !== day) return;

    const values = {} as Record<K, number | null>;
    let anyValue = false;
    for (const key of Object.keys(def.columns) as K[]) {
      if (!(key in index)) {
        values[key] = null;
        continue;
      }
      const parsed = cell.safeParse(raw[index[key]] ?? "");
      if (!parsed.success) {
        throw new OutlookParseError(def.report, `${where}: "${names[index[key]]}" is not a number: "${raw[index[key]]}"`);
      }
      values[key] = parsed.data;
      if (parsed.data !== null) anyValue = true;
    }
    if (!anyValue) return; // all blank: future interval, or the spring-forward gap

    const t = pacificToUtc(rowDay, time);
    if (t === null) {
      // Data inside a time that doesn't exist. Never seen; fail loudly if it happens.
      throw new OutlookParseError(def.report, `${where}: values at ${time}, which doesn't exist on ${rowDay}`);
    }
    rows.push({ t, ...values } as ParsedRow<K>);
  });

  return { report: def.report, rows, extraColumns, missingOptional };
}
