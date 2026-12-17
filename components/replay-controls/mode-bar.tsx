import Link from "next/link";
import { day, time } from "../format";
import { CONTENT } from "../section";
import type { View } from "../view";

/** Live or replay, the date and the clock. Stays in view and stays light in every state. */
export function ModeBar({
  view,
  now = view?.now,
  hrefs,
  children,
}: {
  view: View | null;
  /** The clock, when it runs ahead of the view. */
  now?: string;
  hrefs: { live: string; replay: string };
  children?: React.ReactNode;
}) {
  const replay = view?.mode === "replay";
  const tab = (on: boolean) =>
    `flex h-target items-center border border-ink px-3 tablet:px-4 ${on ? "bg-ink font-strong text-page" : ""}`;
  return (
    <header className="sticky top-0 z-10 border-b border-ink bg-page text-ink">
      <div className={`${CONTENT} flex flex-wrap items-center gap-x-3 tablet:gap-x-6 gap-y-2 py-2`}>
        <p className="hidden font-strong tablet:block">Grid Watch</p>
        <nav className="flex" aria-label="Mode">
          <Link href={hrefs.live} aria-current={!replay ? "page" : undefined} className={tab(!replay)}>
            Live
          </Link>
          <Link href={hrefs.replay} aria-current={replay ? "page" : undefined} className={tab(replay)}>
            Replay
          </Link>
        </nav>
        <p className="ml-auto text-right">
          {view && now ? (
            <>
              <span className="block font-strong">
                {/* On a phone the Replay tab beside it says this. */}
                {replay && <span className="hidden tablet:inline">Replay, </span>}
                {day(now)}
              </span>
              <span className="block text-small">
                {time(now)}
                {!replay && view.status.asOf && (
                  <span className="hidden tablet:inline">. Last update {time(view.status.asOf)}</span>
                )}
              </span>
            </>
          ) : (
            "Loading"
          )}
        </p>
      </div>
      {children}
    </header>
  );
}
