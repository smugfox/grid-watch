import "server-only";
import type { ReactNode } from "react";
import { loadScenario, SCENARIOS } from "@/app/wireframes/scenarios";
import { MODE_HREFS } from "@/app/links";
import { Curves } from "@/components/curves/curves";
import { Emissions } from "@/components/emissions/emissions";
import { EventLog } from "@/components/event-log/event-log";
import { Guide } from "@/components/guide/guide";
import { StatusIcon } from "@/components/icons/status-icon";
import { ModeBar } from "@/components/replay-controls/mode-bar";
import { CONTENT } from "@/components/section";
import { LEVEL_WORDS, StatusChip } from "@/components/status-chip";
import { Fullness } from "@/components/status-header/fullness";
import { DataStrip, StatusHeader } from "@/components/status-header/status-header";
import { FuelTable } from "@/components/supply-mix/fuel-table";
import { SupplyMix } from "@/components/supply-mix/supply-mix";
import { fillsScreen, type View } from "@/components/view";
import { REPLAY_DAYS } from "@/lib/grid/replay";
import { getReplayDay } from "@/lib/grid/replay-store";
import type { StoredDay } from "@/lib/grid/view-at";
import type { StatusLevel } from "@/lib/status";
import { CalendarDemo, ReplayDemo, RisingDemo, SpeedDemo, TimelineDemo } from "./demos";
import { Frame } from "./ui";

/**
 * Live renders of the real components, for the entries that have one. Every view comes from a
 * stored day at a real moment, the same scenarios the wireframes use; each frame says which.
 */

const LEVELS: StatusLevel[] = ["normal", "tight", "emergency", "delayed"];
const HEAT_WAVE = "2022-09-06";

async function scenario(id: string): Promise<{ view: View; stored: StoredDay; note: string }> {
  const s = SCENARIOS.find((x) => x.id === id)!;
  const loaded = await loadScenario(s);
  if (!loaded) throw new Error(`Scenario ${id} has no data`);
  return { ...loaded, note: s.note };
}

async function heatWave(): Promise<StoredDay> {
  const full = await getReplayDay(HEAT_WAVE);
  if (!full) throw new Error(`No stored day ${HEAT_WAVE}`);
  return { day: full.day, alerts: full.alerts };
}

/** 4:00 pm PT on Sep 6, 2022, when EEA 1 and 2 began. */
const pt = (hhmm: string) => new Date(`${HEAT_WAVE}T${hhmm}:00-07:00`).toISOString();

/** A whole section, on the field it sits on when the screen is red. */
function OnField({ view, children }: { view: View; children: ReactNode }) {
  return <div className={fillsScreen(view.status) ? "bg-emergency text-on-emergency" : ""}>{children}</div>;
}

async function statusHeader(level: string, label?: string): Promise<ReactNode> {
  const { view, note } = await scenario(level);
  return (
    <Frame note={label ?? note} flush>
      <DataStrip view={view} />
      <StatusHeader view={view} />
    </Frame>
  );
}

/** Live examples placed under an examples section's items, keyed `entry#item`. */
export async function itemExample(entryId: string, itemId: string | undefined): Promise<ReactNode> {
  if (entryId === "status-header" && itemId && LEVELS.includes(itemId as StatusLevel)) return statusHeader(itemId, "Live render");
  return null;
}

/** One live example near the top of an entry's page, when it has one. */
export async function entryExample(id: string): Promise<ReactNode> {
  switch (id) {
    case "status-icon":
      return (
        <Frame note="The four icons, beside their words">
          <ul className="flex flex-wrap gap-x-8 gap-y-3 text-level">
            {LEVELS.map((l) => (
              <li key={l} className="flex items-center gap-2">
                <StatusIcon level={l} className="size-[1.1em]" />
                {LEVEL_WORDS[l]}
              </li>
            ))}
          </ul>
        </Frame>
      );
    case "status-chip":
    case "status-levels":
      return (
        <Frame note="The four levels as chips">
          <p className="flex flex-wrap gap-3">
            {LEVELS.map((l) => (
              <StatusChip key={l} level={l} />
            ))}
          </p>
        </Frame>
      );
    case "fullness": {
      const { view, note } = await scenario("normal");
      return (
        <Frame note={note}>
          <div className="max-w-[28rem]">
            <Fullness view={view} />
          </div>
        </Frame>
      );
    }
    case "delayed-data":
      return statusHeader("delayed");
    case "rising-field":
      return (
        <Frame note="Sep 6, 2022, in replay: 3:55 pm PT, tight, then 4:00 pm PT, when EEA 1 and 2 began" flush>
          <RisingDemo stored={await heatWave()} from={pt("15:55")} to={pt("16:00")} />
        </Frame>
      );
    case "timeline":
      return (
        <Frame note="Sep 6, 2022. Drag the circle or use the arrow keys">
          <TimelineDemo stored={await heatWave()} at={pt("15:00")} />
        </Frame>
      );
    case "speed-picker":
      return (
        <Frame note="Slow, Medium and Fast">
          <SpeedDemo />
        </Frame>
      );
    case "day-calendar":
      return (
        <Frame note="Marks come from CAISO's numbers since Aug 2021 and from alerts on the notable days">
          <CalendarDemo days={REPLAY_DAYS} start={HEAT_WAVE} />
        </Frame>
      );
    case "replay-controls":
    case "replay":
      return (
        <Frame note="Sep 6, 2022, with a clock of its own. Picking another day opens it in Replay">
          <ReplayDemo stored={await heatWave()} days={REPLAY_DAYS} date={HEAT_WAVE} at={pt("15:00")} />
        </Frame>
      );
    case "mode-bar": {
      const live = await scenario("normal");
      const replay = await scenario("emergency");
      return (
        <div className="flex flex-col gap-4 [&_header]:static">
          <Frame note={live.note} flush>
            <ModeBar view={live.view} hrefs={MODE_HREFS} />
          </Frame>
          <Frame note={replay.note} flush>
            <ModeBar view={replay.view} hrefs={MODE_HREFS} />
          </Frame>
        </div>
      );
    }
    case "curves": {
      const normal = await scenario("normal");
      const emergency = await scenario("emergency");
      return (
        <div className="flex flex-col gap-4">
          {[normal, emergency].map((s) => (
            <Frame key={s.note} note={s.note} flush>
              <OnField view={s.view}>
                <div className={CONTENT}>
                  <Curves view={s.view} />
                </div>
              </OnField>
            </Frame>
          ))}
        </div>
      );
    }
    case "supply-mix": {
      const { view, note } = await scenario("normal");
      return (
        <Frame note={note}>
          <SupplyMix view={view} />
        </Frame>
      );
    }
    case "fuel-table": {
      const { view, note } = await scenario("normal");
      // As the supply mix does: the latest reading with fuel data, and its positive parts.
      const iv = view.day.intervals.filter((i) => Object.values(i.fuel).some((v) => v !== null)).at(-1);
      if (!iv) return null;
      const total = Object.values(iv.fuel).reduce<number>((a, v) => a + Math.max(0, v ?? 0), 0);
      return (
        <Frame note={note}>
          <div className="max-w-[36rem]">
            <FuelTable values={iv.fuel} total={total} />
          </div>
        </Frame>
      );
    }
    case "emissions": {
      const { view, note } = await scenario("normal");
      return (
        <Frame note={note}>
          <div className="max-w-reason">
            <Emissions view={view} />
          </div>
        </Frame>
      );
    }
    case "event-log": {
      const { view, note } = await scenario("emergency");
      return (
        <Frame note={note}>
          <EventLog view={view} />
        </Frame>
      );
    }
    case "guide":
      return (
        <Frame note="The whole guide, as it sits at the end of every page">
          <Guide />
        </Frame>
      );
    default:
      return null;
  }
}
