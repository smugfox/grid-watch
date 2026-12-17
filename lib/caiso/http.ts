/**
 * The one place that talks to CAISO over HTTP. Server-side only: API routes
 * and scripts import this, the client never does.
 */

export const OUTLOOK_CURRENT_BASE = "https://www.caiso.com/outlook/current";
export const OUTLOOK_HISTORY_BASE = "https://www.caiso.com/outlook/history";
export const OASIS_BASE = "https://oasis.caiso.com/oasisapi";

const SITE = "https://gridwatch.mrkitsune.com";

/** Identifies us to CAISO. Email is optional and only added when set. */
export function userAgent(): string {
  const email = process.env.CONTACT_EMAIL?.trim();
  const contact = email ? `; contact: ${email}` : "";
  return `grid-watch/0.1 (portfolio project; +${SITE}${contact})`;
}

export class CaisoHttpError extends Error {
  constructor(
    readonly url: string,
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "CaisoHttpError";
  }
}

/**
 * Plain GET with a timeout and our User-Agent. Returns the raw bytes so the
 * caller can decide between text (Outlook CSV) and zip (OASIS).
 */
export async function fetchCaiso(
  url: string,
  { timeoutMs = 30_000 }: { timeoutMs?: number } = {},
): Promise<Uint8Array> {
  const res = await fetch(url, {
    headers: { "User-Agent": userAgent() },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new CaisoHttpError(url, res.status, `CAISO ${res.status} for ${url}`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

/**
 * Like fetchCaiso, but never throws for HTTP status: returns the status,
 * text body and Last-Modified so callers can treat 404 as "no file".
 */
export async function fetchCaisoText(
  url: string,
  { timeoutMs = 15_000 }: { timeoutMs?: number } = {},
): Promise<{ status: number; text: string; lastModified: string | null }> {
  const res = await fetch(url, {
    headers: { "User-Agent": userAgent() },
    signal: AbortSignal.timeout(timeoutMs),
  });
  const lastModified = res.headers.get("last-modified");
  return {
    status: res.status,
    text: res.ok ? await res.text() : "",
    lastModified: lastModified ? new Date(lastModified).toISOString() : null,
  };
}

/** Today's Outlook CSV URL. `date` is a Pacific calendar day, YYYY-MM-DD. */
export function outlookUrl(report: string, date?: string): string {
  if (!date) return `${OUTLOOK_CURRENT_BASE}/${report}.csv`;
  return `${OUTLOOK_HISTORY_BASE}/${date.replaceAll("-", "")}/${report}.csv`;
}
