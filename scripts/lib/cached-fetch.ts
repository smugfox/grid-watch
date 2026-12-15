/**
 * Script-only wrapper (spike, backfill, spot check): serves CAISO responses from scripts/spike/.cache/ when
 * present, otherwise fetches once (politely spaced) and saves the body.
 * Reruns never hit CAISO. Delete the cache folder to refetch.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fetchCaiso } from "../../lib/caiso/http";

const CACHE_DIR = path.join(import.meta.dirname, "..", "spike", ".cache"); // one cache for all scripts
const MIN_GAP_MS = 5_000; // OASIS asks for at least 5s between requests; use it for everything.

let lastRequestAt = 0;
export let networkRequests = 0;

export async function cachedFetch(url: string, cacheKey: string): Promise<Uint8Array> {
  const file = path.join(CACHE_DIR, cacheKey);
  try {
    return new Uint8Array(await readFile(file));
  } catch {
    // not cached yet
  }

  const wait = lastRequestAt + MIN_GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));

  console.error(`  fetch ${url}`);
  lastRequestAt = Date.now();
  networkRequests++;
  const body = await fetchCaiso(url);

  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
  return body;
}
