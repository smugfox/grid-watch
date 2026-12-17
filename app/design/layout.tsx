import type { Metadata } from "next";
import Link from "next/link";
import { CONTENT } from "@/components/section";
import { hrefOf, loadDesignSystem } from "@/lib/dsds/load";

export const metadata: Metadata = {
  title: { default: "Design system, Grid Watch", template: "%s, Grid Watch design system" },
  description: "Grid Watch's design system: tokens, foundations, components and patterns, documented in DSDS 0.25.1, with live examples on real CAISO data.",
};

/** The design system pages. Same tokens and type as the console, with a contents list beside each page. */
export default function DesignLayout({ children }: LayoutProps<"/design">) {
  const ds = loadDesignSystem();
  const nav = [
    { title: "Start", entries: [{ name: "Overview", href: "/design" }, { name: "Tokens", href: "/design/tokens" }] },
    ...ds.groups.map((g) => ({ title: g.title, entries: g.entries.map((e) => ({ name: e.name, href: hrefOf(e) })) })),
  ];
  return (
    <>
      <header className="border-b border-ink">
        <div className={`${CONTENT} flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3`}>
          <p className="flex flex-wrap items-baseline gap-x-3">
            <Link href="/" className="font-strong">
              Grid Watch
            </Link>
            <Link href="/design">Design system</Link>
          </p>
          <p className="text-small text-ink-muted">
            DSDS {ds.schemaVersion}. Version {ds.system.metadata?.version}
          </p>
        </div>
      </header>
      <div className={`${CONTENT} grid gap-x-6 desktop:grid-cols-12`}>
        <nav aria-label="Design system" className="border-b border-line py-6 desktop:sticky desktop:top-0 desktop:col-span-3 desktop:max-h-dvh desktop:self-start desktop:overflow-y-auto desktop:border-b-0 desktop:pr-6">
          <details className="desktop:hidden">
            <summary className="flex h-target cursor-pointer items-center font-strong">Contents</summary>
            <NavLists nav={nav} />
          </details>
          <div className="hidden desktop:block">
            <NavLists nav={nav} />
          </div>
        </nav>
        <main className="min-w-0 py-6 pb-24 desktop:col-span-9">{children}</main>
      </div>
      <footer className="border-t border-line">
        <div className={`${CONTENT} flex flex-col gap-1 py-8 text-small`}>
          <p>
            Written in the <a href="https://designsystemdocspec.org" className="underline">Design System Doc Spec</a> {ds.schemaVersion}, and checked
            with its reference validator in strict mode. Every example runs on stored CAISO data.
          </p>
          <p>Grid Watch is not a CAISO product.</p>
        </div>
      </footer>
    </>
  );
}

function NavLists({ nav }: { nav: { title: string; entries: { name: string; href: string }[] }[] }) {
  return (
    <div className="flex flex-col gap-6 pt-3 desktop:pt-0">
      {nav.map((g) => (
        <div key={g.title} className="flex flex-col gap-1">
          <h2 className="text-small font-strong">{g.title}</h2>
          <ul className="flex flex-col">
            {g.entries.map((e) => (
              <li key={e.href}>
                <Link href={e.href} className="flex min-h-row items-center hover:underline">
                  {e.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
