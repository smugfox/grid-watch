import type { Status, StatusLevel } from "../status";
import type { Alert, GridDay } from "./types";

/**
 * What every console section receives. The shapes come from docs/api.md, so
 * live data and replay can both fill it. Sections take `null` while loading.
 */
export type View = {
  mode: "live" | "replay";
  /** Actual values after `now` are null, as in live data. */
  day: GridDay;
  now: string;
  status: Status;
  /** Alerts that are known at `now`: active, ended, or (live only) upcoming. */
  alerts: Alert[];
  /** How many alerts the whole day has. Replay keeps room for them, so the page doesn't jump when one starts. */
  alertsInDay: number;
  /** Replay only: the longest reason at each level of the day, to keep room for them. */
  longestReasons?: string[];
  /** Live only: CAISO's alerts API failed, so an alert may be missing. Not the same as no alerts. */
  alertsMissing?: boolean;
  /** Replay only: a day without alert history, so the level comes from the numbers alone. */
  alertsUnknown?: boolean;
  /** Notable moments up to `now`, oldest first. */
  moments: Moment[];
};

/** A stretch of the day at one level. */
export type Stretch = { from: string; to: string; level: StatusLevel };

export type Moment = {
  t: string;
  text: string;
  value?: string;
  /** What it means, in a few plain words. */
  note?: string;
  /** The level it changed to. Shown after the text, with its color and icon. */
  level?: StatusLevel;
  alert?: boolean;
};
