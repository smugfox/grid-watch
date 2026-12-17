import Link from "next/link";
import { StatusChip } from "@/components/status-chip";
import { hrefOf, loadDesignSystem } from "@/lib/dsds/load";
import { Markdown, SectionView } from "./ui";

/** The system entry: what Grid Watch is, its principles and words, and everything it documents. */
export default function DesignOverview() {
  const ds = loadDesignSystem();
  const { system } = ds;
  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-3">
        <h1 className="text-level">Design system</h1>
        <Markdown text={system.description} className="text-reason" />
        <p className="flex flex-wrap gap-3" aria-label="The four levels">
          <StatusChip level="normal" />
          <StatusChip level="tight" />
          <StatusChip level="emergency" />
          <StatusChip level="delayed" />
        </p>
      </div>

      {system.sections?.map((s, i) => <SectionView key={i} section={s} entry={system} />)}

      <section className="flex flex-col gap-3" aria-label="Contents">
        <h2 className="text-heading">Contents</h2>
        <div className="flex flex-col border-t border-line py-3">
          <Link href="/design/tokens" className="font-strong underline">
            Tokens
          </Link>
          <p className="text-small text-ink-muted">
            {ds.tokens.length} tokens, built from app/globals.css into W3C Design Tokens. {ds.theme ? `One theme, ${ds.theme.name}.` : ""}
          </p>
        </div>
        {ds.groups.map((g) => (
          <div key={g.title} className="flex flex-col gap-2 border-t border-line py-3">
            <h3 className="font-strong">{g.title}</h3>
            <ul className="grid gap-x-6 gap-y-2 tablet:grid-cols-2">
              {g.entries.map((e) => (
                <li key={e.id} className="flex flex-col">
                  <Link href={hrefOf(e)} className="underline">
                    {e.name}
                  </Link>
                  <span className="text-small text-ink-muted">{firstSentence(e.description)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}

/** The opening sentence of a description, without its Markdown. */
function firstSentence(md: string): string {
  const plain = md.replace(/`([^`]+)`/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/<dsds:[^>]+>/g, "");
  const m = /^(.+?[.!?])(\s|$)/.exec(plain);
  return m ? m[1] : plain;
}
