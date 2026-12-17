import { Curves } from "@/components/curves/curves";
import { Emissions } from "@/components/emissions/emissions";
import { EventLog } from "@/components/event-log/event-log";
import { Guide } from "@/components/guide/guide";
import { ModeBar } from "@/components/replay-controls/mode-bar";
import { ReplayControls } from "@/components/replay-controls/replay-controls";
import { CONTENT } from "@/components/section";
import { DataStrip, StatusHeader } from "@/components/status-header/status-header";
import { SupplyMix } from "@/components/supply-mix/supply-mix";
import { fillsScreen, type View } from "@/components/view";

/** The whole page, in the order set by docs/design/wireframes.md. */
export function Console({ view, label }: { view: View | null; label: string }) {
  const replay = view?.mode === "replay";
  const red = view !== null && fillsScreen(view.status);
  return (
    <div className={replay ? "pb-[176px] desktop:pb-0" : ""}>
      <ModeBar view={view}>
        {replay && (
          <div className={`${CONTENT} hidden border-t border-line py-2 desktop:block`}>
            <ReplayControls view={view} label={label} />
          </div>
        )}
      </ModeBar>
      <main>
        <h1 className="sr-only">Grid Watch</h1>
        <DataStrip view={view} />
        <div className={red ? "bg-emergency text-on-emergency" : ""}>
          <StatusHeader view={view} />
          <div className={CONTENT}>
            <Curves view={view} />
          </div>
        </div>
        <div className={`${CONTENT} grid gap-x-6 border-t border-line desktop:grid-cols-12`}>
          <div className="min-w-0 desktop:col-span-8">
            <SupplyMix view={view} />
          </div>
          <div className="min-w-0 border-t border-line desktop:col-span-4 desktop:border-t-0">
            <Emissions view={view} />
          </div>
        </div>
        <div className={CONTENT}>
          <div className="border-t border-line">
            <EventLog view={view} />
          </div>
          <div className="border-t border-line">
            <Guide />
          </div>
        </div>
      </main>
      <footer className="border-t border-line">
        <p className={`${CONTENT} py-6 text-small`}>
          Data from the California ISO. Grid Watch is not an official CAISO product.
        </p>
      </footer>
      {replay && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-ink bg-page px-4 py-3 desktop:hidden">
          <ReplayControls view={view} label={label} />
        </div>
      )}
    </div>
  );
}
