import Link from "next/link";
import { notFound } from "next/navigation";
import { Curves } from "@/components/curves/curves";
import { Emissions } from "@/components/emissions/emissions";
import { EventLog } from "@/components/event-log/event-log";
import { Guide } from "@/components/guide/guide";
import { ModeBar } from "@/components/replay-controls/mode-bar";
import { CONTENT } from "@/components/section";
import { DataStrip, StatusHeader } from "@/components/status-header/status-header";
import { SupplyMix } from "@/components/supply-mix/supply-mix";
import { fillsScreen, type View } from "@/components/view";
import { REPLAY_DAYS } from "@/lib/grid/replay";
import { MODE_HREFS } from "../../links";
import { ReplayConsole } from "@/app/replay/replay-console";
import { loadScenario, SCENARIOS } from "../../scenarios";
import { SECTIONS } from "../../sections";
import type { StoredDay } from "@/lib/grid/view-at";

/** Dev-only route, so it may block on params. */
export const instant = false;

export const generateStaticParams = () => SECTIONS.map((s) => ({ section: s.id }));

function draw(section: string, view: View | null, stored: StoredDay | null) {
  switch (section) {
    case "status":
      return (
        <>
          <DataStrip view={view} />
          <StatusHeader view={view} />
        </>
      );
    case "curves":
      return (
        <div className={view && fillsScreen(view.status) ? "bg-emergency text-on-emergency" : ""}>
          <div className={CONTENT}>
            <Curves view={view} />
          </div>
        </div>
      );
    case "supply":
      return (
        <div className={CONTENT}>
          <SupplyMix view={view} />
        </div>
      );
    case "emissions":
      return (
        <div className={CONTENT}>
          <div className="max-w-reason">
            <Emissions view={view} />
          </div>
        </div>
      );
    case "log":
      return (
        <div className={CONTENT}>
          <EventLog view={view} />
        </div>
      );
    default:
      return (
        <div className="[&_header]:static">
          {view?.mode === "replay" && stored ? (
            <ReplayConsole barOnly hrefs={MODE_HREFS} days={REPLAY_DAYS} stored={stored} now={view.now} />
          ) : (
            <ModeBar view={view} hrefs={MODE_HREFS} />
          )}
        </div>
      );
  }
}

export default async function SectionPage({ params }: PageProps<"/wireframes/section/[section]">) {
  if (process.env.NODE_ENV === "production") notFound();
  const { section: id } = await params;
  const section = SECTIONS.find((s) => s.id === id);
  if (!section) notFound();
  const states = await Promise.all(
    SCENARIOS.filter((s) => s.isState).map(async (s) => ({ ...s, loaded: await loadScenario(s) })),
  );
  return (
    <main className="pb-24">
      <div className={`${CONTENT} flex flex-col gap-2 py-8`}>
        <Link href="/wireframes" className="underline">
          All wireframes
        </Link>
        <h1 className="text-level">{section.name}</h1>
        <p className="max-w-prose">{section.note}</p>
      </div>
      {id === "guide" && (
        <div className={CONTENT}>
          <Guide />
        </div>
      )}
      {(id === "guide" ? [] : states).map((s) => (
        <div key={s.id} className="mt-12">
          <div className={`${CONTENT} bg-page-sunken py-2`}>
            <h2 className="font-strong">{s.name}</h2>
            <p className="text-small">{s.note}</p>
          </div>
          {draw(id, s.loaded?.view ?? null, s.loaded?.stored ?? null)}
        </div>
      ))}
    </main>
  );
}
