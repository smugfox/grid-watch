import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CONTENT } from "@/components/section";
import { SCENARIOS } from "./scenarios";
import { SECTIONS } from "./sections";

export const metadata: Metadata = { title: "Wireframes, Grid Watch", robots: { index: false } };

/** Index of the wireframes for docs/design/wireframes.md. Dev only: 404 in production. */
export default function WireframesIndex() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className={`${CONTENT} flex flex-col gap-12 py-12`}>
      <header className="flex flex-col gap-3">
        <h1 className="text-level">Grid Watch wireframes</h1>
        <p className="max-w-prose">
          Structure and states, not final design. Numbers are real CAISO readings from stored days. Replay
          works. Live is a stored day.
        </p>
      </header>
      <section>
        <h2 className="mb-3 text-heading">Each section in six states</h2>
        <ul className="grid gap-x-6 tablet:grid-cols-2">
          {SECTIONS.map((s) => (
            <li key={s.id} className="border-t border-line py-3">
              <Link href={`/wireframes/section/${s.id}`} className="font-strong underline">
                {s.name}
              </Link>
              <p className="text-small">{s.note}</p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-6 text-heading">The whole page</h2>
        <div className="flex flex-col gap-12">
          {SCENARIOS.map((s) => (
            <article key={s.id}>
              <h3 className="font-strong">
                <Link href={`/wireframes/page/${s.id}`} className="underline">
                  {s.name}
                </Link>
              </h3>
              <p className="mb-3 text-small">{s.note} Scroll inside each frame, or open the full page.</p>
              <div className="flex flex-wrap gap-6">
                <Frame id={s.id} name={`${s.name}, desktop`} width={1440} height={1200} />
                <Frame id={s.id} name={`${s.name}, phone`} width={390} height={1200} />
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

/** The page at its true width, shown at 60%. */
function Frame({ id, name, width, height }: { id: string; name: string; width: number; height: number }) {
  const zoom = 0.6;
  return (
    <div
      className="max-w-full overflow-hidden border border-line-strong"
      style={{ width: width * zoom + 2, height: height * zoom + 2 }}
    >
      <iframe
        title={name}
        src={`/wireframes/page/${id}`}
        loading="lazy"
        className="origin-top-left border-0"
        style={{ width, height, maxWidth: "none", transform: `scale(${zoom})` }}
      />
    </div>
  );
}
