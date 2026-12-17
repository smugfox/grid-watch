/**
 * Reads the design system docs in dsds/ (DSDS 0.25.1) for the /design pages. Server-only.
 * The pages are prerendered, so this runs at build time; production never reads the disk.
 */
import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";

// ---------- the parts of DSDS these pages show ----------

export type Ref = { to?: string; href?: string; rel?: string; role?: string; note?: string };
export type Check = { kind: string; href?: string; role?: string; note?: string; to?: string };
export type Guideline = {
  id?: string;
  level?: "must" | "should" | "may" | "should-not" | "must-not";
  statement?: string;
  checks?: Check[];
  refs?: Ref[];
  alternatives?: Ref[];
  tags?: string[];
};
export type Definition = { id?: string; term?: string; definition?: string; uses?: Ref[]; refs?: Ref[] };
export type Example = { id?: string; title: string; description?: string };
export type Freeform = { title: string; body?: string };
export type Section = {
  kind: "guidelines" | "definitions" | "steps" | "examples" | "section";
  for: "all" | "human" | "agent";
  framing?: "when-to-use" | "how-to-use";
  title?: string;
  description?: string;
  context?: string;
  tags?: string[];
  items?: (Guideline & Definition & Example)[];
  freeform?: Freeform[];
};
export type TraitValue = { id: string; description: string };
export type Trait = { traitType: "variant" | "state"; kind: "enum" | "boolean"; id: string; name?: string; description: string; values?: TraitValue[] };
export type Entry = {
  kind: "system" | "token" | "theme" | "component" | "entry";
  id: string;
  name: string;
  description: string;
  metadata?: {
    group?: string;
    status?: { status: string } | { status: string }[];
    version?: string;
    platforms?: string[];
    url?: string;
    origin?: { method?: string; author?: string; note?: string };
  };
  sections?: Section[];
  uses?: Ref[];
  alternatives?: Ref[];
  refs?: Ref[];
  source?: string | ({ platform?: string; href: string } | string)[];
  imports?: { platform: string; code: string }[];
  traits?: Trait[];
  tokenType?: string;
  colorScheme?: string;
};
type BaseDoc = { schemaVersion: string; name: string; entries: Entry[]; refs?: Ref[] };

// ---------- DTCG ----------

type DtcgToken = { $type?: string; $value: unknown; $description?: string; $extensions?: Record<string, { css?: string; cssValue?: string; note?: string }> };

// ---------- load ----------

const DIR = path.join(process.cwd(), "dsds");
const read = <T,>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;

export type Group = { title: string; path: string; entries: Entry[] };

export type DesignSystem = {
  schemaVersion: string;
  system: Entry;
  theme: Entry | undefined;
  entries: Entry[];
  tokens: Entry[];
  groups: Group[];
  /** Entry id to entry, for every entry including tokens. */
  byId: Map<string, Entry>;
  /** Entry id to the entries that point at it with `uses`, read backwards (processing model §5). */
  usedBy: Map<string, Entry[]>;
  /** Token id to its value in tokens/grid-watch.tokens.json. */
  tokenValue: (id: string) => DtcgToken | undefined;
};

let cached: DesignSystem | null = null;

/** The whole project: the base document, and every file its `rel: file` refs point at. */
export function loadDesignSystem(): DesignSystem {
  if (cached) return cached;
  const base = read<BaseDoc>(path.join(DIR, "grid-watch.dsds.json"));
  const files = (base.refs ?? []).filter((r) => r.rel === "file" && r.href).map((r) => path.join(DIR, r.href!));
  const tokens: Entry[] = [];
  const entries: Entry[] = [];
  for (const file of files) {
    const doc = read<BaseDoc | Entry>(file);
    const list = "schemaVersion" in doc ? doc.entries : [doc];
    for (const e of list) (e.kind === "token" ? tokens : entries).push(e);
  }

  const system = base.entries.find((e) => e.kind === "system")!;
  const theme = base.entries.find((e) => e.kind === "theme");
  const all = [...base.entries, ...tokens, ...entries];
  const byId = new Map(all.map((e) => [e.id, e]));

  const usedBy = new Map<string, Entry[]>();
  for (const e of all) {
    for (const u of e.uses ?? []) {
      if (!u.to) continue;
      const target = u.to.split("#")[0];
      usedBy.set(target, [...(usedBy.get(target) ?? []), e]);
    }
  }

  const of = (prefix: string) => entries.filter((e) => e.metadata?.group?.startsWith(prefix));
  const groups: Group[] = [
    { title: "Foundations", path: "foundation", entries: of("foundation.") },
    { title: "Components", path: "component", entries: of("component.") },
    { title: "Patterns", path: "pattern", entries: of("pattern.") },
  ];

  const dtcg = read<Record<string, unknown>>(path.join(process.cwd(), "tokens", "grid-watch.tokens.json"));
  const tokenValue = (id: string) => {
    let node: unknown = dtcg;
    for (const seg of id.split(".")) node = (node as Record<string, unknown> | undefined)?.[seg];
    return node as DtcgToken | undefined;
  };

  cached = { schemaVersion: base.schemaVersion, system, theme, entries, tokens, groups, byId, usedBy, tokenValue };
  return cached;
}

/** The page an entry is documented on. Tokens share one page, anchored by id. */
export function hrefOf(e: Pick<Entry, "kind" | "id">): string {
  return e.kind === "token" ? `/design/tokens#${e.id}` : e.kind === "system" ? "/design" : `/design/${e.id}`;
}

/** Where a `to` pointer or a `dsds:` link goes: `entry` or `entry#item`. */
export function hrefOfTarget(ds: DesignSystem, to: string): string | null {
  const [id, address] = to.split("#");
  const e = ds.byId.get(id);
  if (!e) return null;
  const page = hrefOf(e);
  return address && e.kind !== "token" ? `${page}#${address}` : page;
}

export const statusOf = (e: Entry) => [e.metadata?.status ?? []].flat()[0]?.status;
