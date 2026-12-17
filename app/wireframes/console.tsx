"use client";


import { memo } from "react";
import { Curves } from "@/components/curves/curves";
import { Emissions } from "@/components/emissions/emissions";
import { EventLog } from "@/components/event-log/event-log";
import { Guide } from "@/components/guide/guide";
import { ModeBar } from "@/components/replay-controls/mode-bar";
import { type Time, TimeContext } from "@/components/motion";
import { CONTENT } from "@/components/section";
import { RisingField } from "@/components/status-header/rising-field";
import { DataStrip, StatusHeader } from "@/components/status-header/status-header";
import { SupplyMix } from "@/components/supply-mix/supply-mix";
import type { View } from "@/components/view";
import { MODE_HREFS } from "./links";

const STILL: Time = { runs: false };

/** The whole page, in the order set by docs/design/wireframes.md. */
export function Console({
  view,
  now,
  time = STILL,
  controls,
}: {
  view: View | null;
  now?: string;
  /** How time runs. Keep the same object until it changes. */
  time?: Time;
  controls?: React.ReactNode;
}) {
  const replay = view?.mode === "replay";
  return (
    <div className={replay ? "pb-[11.5rem] tablet:pb-[8.5rem] desktop:pb-0" : ""}>
      <ModeBar view={view} now={now} hrefs={MODE_HREFS}>
        {replay && (
          // One copy: fixed to the bottom on a phone, in the bar on desktop.
          <div className="fixed inset-x-0 bottom-0 border-t border-ink bg-page px-4 py-3 desktop:static desktop:mx-auto desktop:w-full desktop:max-w-content desktop:border-line desktop:px-16 desktop:py-2">
            {controls}
          </div>
        )}
      </ModeBar>
      <TimeContext value={time}>
        <Sections view={view} />
      </TimeContext>
      <footer className="border-t border-line">
        <p className={`${CONTENT} py-6 text-small`}>
          Data from the California ISO. Grid Watch is not an official CAISO product.
        </p>
      </footer>
    </div>
  );
}

/** The flag and the chart. While the level changes, this is drawn for both the old view and the new one. */
const topOf = (view: View | null) => (
  <>
    <StatusHeader view={view} />
    <div className={CONTENT}>
      <Curves view={view} />
    </div>
  </>
);

/** Everything under the bar. Remembered, so it redraws only when the view changes, not when the clock ticks. */
const Sections = memo(function Sections({ view }: { view: View | null }) {
  return (
    <main>
      <h1 className="sr-only">Grid Watch</h1>
      <DataStrip view={view} />
      <RisingField view={view}>{topOf}</RisingField>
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
  );
});
