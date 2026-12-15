import { day, time } from "../format";
import { CONTENT } from "../section";
import type { View } from "../view";

/**
 * Wireframe: controls are drawn, not working. The real ones use React Aria
 * (toggle group, select, slider).
 */
export function ModeBar({ view, children }: { view: View | null; children?: React.ReactNode }) {
  const replay = view?.mode === "replay";
  const tab = (on: boolean) =>
    `flex h-target items-center border border-ink px-4 ${on ? "bg-ink font-strong text-page" : ""}`;
  return (
    <header className="sticky top-0 z-10 border-b border-ink bg-page text-ink">
      <div className={`${CONTENT} flex flex-wrap items-center gap-x-6 gap-y-2 py-2`}>
        <p className="hidden font-strong tablet:block">Grid Watch</p>
        <div className="flex" aria-label="Mode">
          <span className={tab(!replay)}>Live</span>
          <span className={tab(replay)}>Replay</span>
        </div>
        <p className="ml-auto text-right">
          {view ? (
            <>
              <span className="block font-strong">
                {replay && "Replay, "}
                {day(view.now)}
              </span>
              <span className="block text-small">
                {time(view.now)}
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
