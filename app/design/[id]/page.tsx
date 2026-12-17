import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hrefOf, loadDesignSystem, statusOf, type Entry } from "@/lib/dsds/load";
import { entryExample, itemExample } from "../examples";
import { Markdown, RefList, SectionView } from "../ui";

const pageEntries = () => {
  const ds = loadDesignSystem();
  return ds.groups.flatMap((g) => g.entries);
};

export const generateStaticParams = () => pageEntries().map((e) => ({ id: e.id }));

export async function generateMetadata({ params }: PageProps<"/design/[id]">): Promise<Metadata> {
  const { id } = await params;
  const e = pageEntries().find((x) => x.id === id);
  return e ? { title: e.name } : {};
}

const KIND_WORDS: Record<string, string> = { foundation: "Foundation", component: "Component", pattern: "Pattern" };

/** One entry: its description, a live example, its sections, and how it connects to the rest. */
export default async function EntryPage({ params }: PageProps<"/design/[id]">) {
  const { id } = await params;
  const ds = loadDesignSystem();
  const entry = pageEntries().find((e) => e.id === id);
  if (!entry) notFound();

  const kind = entry.metadata?.group?.split(".")[0] ?? entry.kind;
  const example = await entryExample(entry.id);
  // Item examples are async, so they are worked out before the sections render.
  const itemRenders = new Map<string, React.ReactNode>();
  for (const s of entry.sections ?? []) {
    if (s.kind !== "examples") continue;
    for (const item of s.items ?? []) itemRenders.set(item.id ?? item.title, await itemExample(entry.id, item.id));
  }

  const usedBy = (ds.usedBy.get(entry.id) ?? []).filter((e) => e.kind !== "system" && e.id !== entry.id);
  const uses = (entry.uses ?? []).filter((u) => u.to);
  const tokens = uses.filter((u) => ds.byId.get(u.to!.split("#")[0])?.kind === "token");
  const others = uses.filter((u) => ds.byId.get(u.to!.split("#")[0])?.kind !== "token");
  const sources = [entry.source ?? []].flat().map((s) => (typeof s === "string" ? s : s.href));

  return (
    <article className="flex flex-col gap-12">
      <div className="flex flex-col gap-3">
        <p className="text-small text-ink-muted">
          {KIND_WORDS[kind] ?? "Entry"}
          {statusOf(entry) ? `. ${capital(statusOf(entry)!)}` : ""}
        </p>
        <h1 className="text-level">{entry.name}</h1>
        <Markdown text={entry.description} className="text-reason" />
        {sources.length > 0 && (
          <p className="text-small">
            Source: {sources.map((s) => <code key={s} className="bg-page-sunken px-1">{s}</code>)}
          </p>
        )}
        {entry.imports?.map((imp) => (
          <pre key={imp.platform} className="overflow-x-auto bg-page-sunken p-3 text-small">
            <code>{imp.code}</code>
          </pre>
        ))}
      </div>

      {example}

      {entry.sections?.map((s, i) => (
        <SectionView key={i} section={s} entry={entry} example={(itemId) => itemRenders.get(itemId ?? "") ?? null} />
      ))}

      {entry.traits?.length ? <Traits entry={entry} /> : null}

      {(others.length > 0 || tokens.length > 0 || usedBy.length > 0) && (
        <section className="flex flex-col gap-3" aria-label="Connections">
          <h2 className="text-heading">Connections</h2>
          <dl>
            {others.length > 0 && (
              <Row term="Uses">
                <RefList refs={others} />
              </Row>
            )}
            {tokens.length > 0 && (
              <Row term="Tokens">
                <RefList refs={tokens} />
              </Row>
            )}
            {usedBy.length > 0 && (
              <Row term="Used by">
                <RefList refs={usedBy.map((e) => ({ to: e.id }))} />
              </Row>
            )}
          </dl>
        </section>
      )}

      <Pager entry={entry} />
    </article>
  );
}

function Traits({ entry }: { entry: Entry }) {
  return (
    <section className="flex flex-col gap-3" aria-label="Variants and states">
      <h2 className="text-heading">Variants and states</h2>
      {entry.traits!.map((t) => (
        <div key={t.id} id={t.id} className="flex scroll-mt-24 flex-col gap-2 border-t border-line py-3">
          <h3 className="font-strong">
            {t.name ?? t.id} <span className="font-regular text-ink-muted">, {t.traitType === "state" ? "a state" : "a variant"}</span>
          </h3>
          <Markdown text={t.description} />
          {t.values && (
            <table className="w-full max-w-prose text-left">
              <thead>
                <tr className="bg-page-sunken">
                  <th scope="col" className="px-2 py-1 font-strong">Value</th>
                  <th scope="col" className="px-2 py-1 font-strong">Means</th>
                </tr>
              </thead>
              <tbody>
                {t.values.map((v) => (
                  <tr key={v.id} className="border-t border-line align-top">
                    <th scope="row" className="px-2 py-1 font-regular">
                      <code>{v.id}</code>
                    </th>
                    <td className="px-2 py-1">{v.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}
    </section>
  );
}

function Row({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-line py-3 tablet:grid-cols-[8rem_minmax(0,1fr)] tablet:gap-x-6">
      <dt className="font-strong">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** The entries before and after this one, in contents order. */
function Pager({ entry }: { entry: Entry }) {
  const list = pageEntries();
  const i = list.findIndex((e) => e.id === entry.id);
  const prev = list[i - 1];
  const next = list[i + 1];
  return (
    <nav aria-label="More pages" className="grid gap-3 border-t border-ink pt-3 tablet:grid-cols-2">
      {prev ? (
        <Link href={hrefOf(prev)} className="flex flex-col">
          <span className="text-small text-ink-muted">Previous</span>
          <span className="underline">{prev.name}</span>
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={hrefOf(next)} className="flex flex-col tablet:items-end tablet:text-right">
          <span className="text-small text-ink-muted">Next</span>
          <span className="underline">{next.name}</span>
        </Link>
      )}
    </nav>
  );
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
