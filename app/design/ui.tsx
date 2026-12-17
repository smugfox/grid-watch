import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { hrefOfTarget, loadDesignSystem, type Check, type Entry, type Guideline, type Ref, type Section } from "@/lib/dsds/load";

/**
 * Renders DSDS content. Markdown fields use a small subset, which is all the docs use:
 * paragraphs, `code`, **bold**, [text](url), [text](dsds:target) and <dsds:target>.
 * A dsds: link becomes a link to the page the target is shown on, never a dsds: href (spec §6.5).
 */
export function Markdown({ text, className = "" }: { text: string; className?: string }) {
  return (
    <>
      {text.split(/\n{2,}/).map((p, i) => (
        <p key={i} className={`max-w-prose text-pretty ${className}`}>
          {inline(p)}
        </p>
      ))}
    </>
  );
}

const TOKEN = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|<dsds:[^>]+>)/g;

export function inline(text: string): ReactNode {
  const ds = loadDesignSystem();
  return text.split(TOKEN).map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i} className="bg-page-sunken px-1">{part.slice(1, -1)}</code>;
    if (part.startsWith("**")) return <strong key={i} className="font-strong">{part.slice(2, -2)}</strong>;
    const auto = /^<dsds:([^>]+)>$/.exec(part);
    if (auto) {
      const [id] = auto[1].split("#");
      const href = hrefOfTarget(ds, auto[1]);
      const label = ds.byId.get(id)?.name ?? auto[1];
      return href ? <Link key={i} href={href} className="underline">{label}</Link> : label;
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      const [, label, url] = link;
      const href = url.startsWith("dsds:") ? hrefOfTarget(ds, url.slice(5)) : url;
      if (!href) return label;
      return href.startsWith("/") ? (
        <Link key={i} href={href} className="underline">{label}</Link>
      ) : (
        <a key={i} href={href} className="underline">{label}</a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

/** A pointer, as a link to the entry's page with the entry's own name. */
export function RefLink({ to }: { to: string }) {
  const ds = loadDesignSystem();
  const [id] = to.split("#");
  const e = ds.byId.get(id);
  const href = hrefOfTarget(ds, to);
  return href && e ? <Link href={href} className="underline">{e.name}</Link> : <>{to}</>;
}

export function RefList({ refs }: { refs: Ref[] }) {
  const tos = refs.filter((r) => r.to);
  return (
    <>
      {tos.map((r, i) => (
        <Fragment key={r.to}>
          {i > 0 && (i === tos.length - 1 ? " and " : ", ")}
          <RefLink to={r.to!} />
        </Fragment>
      ))}
    </>
  );
}

/** An anchor for an item: its own id, or one made from its text (processing model §2). */
export function addressOf(item: { id?: string; term?: string; title?: string; statement?: string }): string | undefined {
  if (item.id) return item.id;
  const text = item.term ?? item.title ?? item.statement;
  return text?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

const LEVELS: Record<NonNullable<Guideline["level"]>, string> = {
  must: "Must",
  should: "Should",
  may: "May",
  "should-not": "Should not",
  "must-not": "Must not",
};

const CONTEXTS: Record<string, string> = { anatomy: "Anatomy", keyboard: "Keyboard", terms: "Terms", events: "Events" };

function sectionTitle(s: Section): string {
  if (s.title) return s.title;
  if (s.kind === "guidelines") return s.framing === "when-to-use" ? "When to use" : "How to use";
  if (s.kind === "definitions" && s.context) return CONTEXTS[s.context] ?? "Definitions";
  if (s.kind === "examples") return "Examples";
  return "Notes";
}

function checkWords(c: Check): string {
  const file = c.href?.replace(/^(\.\.\/)+/, "");
  if (c.kind === "programmatic") return file ? `Checked by ${c.role === "test" ? "a test" : "code"}: ${file}` : "Checked by code";
  if (c.kind === "manual") return "Checked by a person";
  return `Checked by a model (${c.kind})`;
}

/** A guideline, with the target's words when it reuses another with same-as. */
function GuidelineItem({ item, entry }: { item: Guideline; entry: Entry }) {
  const ds = loadDesignSystem();
  const same = item.refs?.find((r) => r.rel === "same-as" && r.to);
  let statement = item.statement;
  let level = item.level;
  let checks = item.checks;
  if (same?.to) {
    const [id, address] = same.to.split("#");
    const target = ds.byId
      .get(id)
      ?.sections?.flatMap((s) => s.items ?? [])
      .find((i) => addressOf(i) === address);
    statement ??= target?.statement;
    level ??= target?.level;
    checks ??= target?.checks;
  }
  return (
    <li id={addressOf(item)} className="grid scroll-mt-24 gap-1 border-t border-line py-3 tablet:grid-cols-[8rem_minmax(0,1fr)] tablet:gap-x-6">
      <p className="font-strong">{level ? LEVELS[level] : ""}</p>
      <div className="flex flex-col gap-1">
        {statement && <p className="max-w-prose text-pretty">{inline(statement)}</p>}
        {same?.to && same.to.split("#")[0] !== entry.id && (
          <p className="text-small text-ink-muted">
            The same rule as in <RefLink to={same.to} />.
          </p>
        )}
        {item.alternatives?.length ? (
          <p className="text-small">
            Use <RefList refs={item.alternatives} /> instead.
          </p>
        ) : null}
        {/* A person's review with nothing more to say is the default, so only tests and notes are shown. */}
        {checks?.filter((c) => c.kind !== "manual" || c.note).map((c, i) => (
          <p key={i} className="text-small text-ink-muted">
            {checkWords(c)}
            {c.note ? `. ${c.note}` : ""}
          </p>
        ))}
      </div>
    </li>
  );
}

/** One DSDS section. `examples` renders each example's live render below its words, when there is one. */
export function SectionView({
  section,
  entry,
  example,
}: {
  section: Section;
  entry: Entry;
  example?: (itemId: string | undefined) => ReactNode;
}) {
  if (section.for === "agent") return null; // spec §5.1: not for people
  const title = sectionTitle(section);
  return (
    <section className="flex flex-col gap-3" aria-label={title}>
      <h2 className="text-heading">{title}</h2>
      {section.description && <Markdown text={section.description} />}
      {section.kind === "guidelines" && (
        <ul>
          {section.items?.map((item, i) => <GuidelineItem key={i} item={item} entry={entry} />)}
        </ul>
      )}
      {section.kind === "definitions" && (
        <dl>
          {section.items?.map((item, i) => (
            <div key={i} id={addressOf(item)} className="grid scroll-mt-24 gap-1 border-t border-line py-3 tablet:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] tablet:gap-x-6">
              <dt className="font-strong">{item.term}</dt>
              <dd className="flex flex-col gap-1">
                {item.definition && <span className="max-w-prose text-pretty">{inline(item.definition)}</span>}
                {item.uses?.length ? (
                  <span className="text-small text-ink-muted">
                    Documented in <RefList refs={item.uses} />.
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {section.kind === "steps" && (
        <ol className="list-decimal pl-6">
          {section.items?.map((item, i) => <li key={i}>{item.title}</li>)}
        </ol>
      )}
      {section.kind === "examples" &&
        section.items?.map((item, i) => (
          <div key={i} id={addressOf(item)} className="flex scroll-mt-24 flex-col gap-2 border-t border-line pt-3">
            <h3 className="font-strong">{item.title}</h3>
            {item.description && <Markdown text={item.description} className="text-small" />}
            {example?.(item.id)}
          </div>
        ))}
      {section.freeform?.map((f) => (
        <div key={f.title} className="flex flex-col gap-1 border-t border-line py-3">
          <h3 className="font-strong">{f.title}</h3>
          {f.body && <Markdown text={f.body} />}
        </div>
      ))}
    </section>
  );
}

/** A bordered window around a live render, with a line saying what it shows. */
export function Frame({ note, children, flush = false }: { note: string; children: ReactNode; flush?: boolean }) {
  return (
    <figure className="flex flex-col border border-ink">
      <figcaption className="border-b border-ink bg-page-sunken px-3 py-1 text-small">{note}</figcaption>
      <div className={`min-w-0 overflow-x-auto ${flush ? "" : "p-4"}`}>{children}</div>
    </figure>
  );
}
