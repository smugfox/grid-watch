import { notFound } from "next/navigation";
import { REPLAY_DAYS } from "@/lib/grid/replay";
import { Console } from "@/components/console/console";
import { MODE_HREFS } from "../../links";
import { ReplayConsole } from "@/app/replay/replay-console";
import { loadScenario, SCENARIOS } from "../../scenarios";

/** Dev-only route, so it may block on params. */
export const instant = false;

export const generateStaticParams = () => SCENARIOS.map((s) => ({ scenario: s.id }));

export default async function WireframePage({ params }: PageProps<"/wireframes/page/[scenario]">) {
  if (process.env.NODE_ENV === "production") notFound();
  const { scenario: id } = await params;
  const scenario = SCENARIOS.find((s) => s.id === id);
  if (!scenario) notFound();
  const loaded = await loadScenario(scenario);
  if (loaded?.view.mode !== "replay") return <Console hrefs={MODE_HREFS} view={loaded?.view ?? null} />;
  return <ReplayConsole hrefs={MODE_HREFS} days={REPLAY_DAYS} stored={loaded.stored} now={loaded.view.now} />;
}
