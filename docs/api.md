# Grid Watch API

The contract between the data layer (build session) and the UI (design session). Build components against these shapes with mock props. Types live in `lib/grid/types.ts` and `lib/status.ts`.

All times are UTC ISO strings. Display them in Pacific time, always labeled (`formatPacificTime` in `lib/status.ts` gives "6:05 pm PT"). Power is MW, emissions are mTCO2/h.

## `GET /api/grid`

Today's live data. Fetched from CAISO at most once every 5 minutes (shared cache). The client should poll every 60 seconds.

```ts
{
  state: "ok" | "delayed";        // "delayed" if any problem or stale data
  status: Status;                 // see below
  day: GridDay;                   // today's intervals
  alerts: { current: Alert[]; upcoming: Alert[] } | null;  // null if the alerts API failed
  problems: { source: string; message: string }[];          // empty when all is well
  sourceUpdatedAt: string | null; // newest Last-Modified from CAISO
  fetchedAt: string;              // when we last fetched from CAISO
}
```

On an unexpected server error it returns `503` with `{ state: "delayed", status: null, problems: [...] }`. Bad CAISO data never causes an error response: it shows up in `problems`.

## `GET /api/replay` and `GET /api/replay/{date}`

Past days for replay, read from committed files in `data/replay/`. `/api/replay` lists the days, `/api/replay/2022-09-06` returns one:

```ts
// /api/replay
{ days: { date: string; label: string; kind: "stress" | "normal" }[] }

// /api/replay/{date}: one of the stored days, prebuilt
// /api/history/{date}: any day from 2018-04-10 to yesterday; stored days from the repo,
//   others fetched from CAISO's history the first time and cached for good
{ day: GridDay; alerts: Alert[]; label: string; kind: "stress" | "normal" | "other"; notes: string[];
  alertsKnown: boolean } // false outside the stored days: CAISO publishes no alert history we can read
```

Replay computes status in the client for the simulated time with the same `getStatus(day, alerts, now)` used live, so live and replay behave the same.

## `GET /api/day-levels/{YYYY-MM}`

The worst level of each day in that month that `data/day-index.json` doesn't cover yet, up to yesterday, from CAISO's numbers alone. Only tight and emergency days are listed.

```ts
{ days: Record<string, "tight" | "emergency">, complete: boolean }
```

`complete: false` means CAISO didn't answer for some day; the response isn't cached, so the next request retries it. A finished month is cached for a year, the current one for an hour.

## Shapes

```ts
type Status = {
  level: "normal" | "tight" | "emergency" | "delayed";
  reason: string;              // one or two sentences, always present: reasonParts joined
  reasonParts: {
    cause: string;             // why the level is what it is: an alert, a shortfall, or late data
    detail: string | null;     // with an alert: a shortfall now, one forecast later today, or the margin
    late: string | null;       // with an alert and late data: "Data is 25 minutes late."
  };
  asOf: string | null;         // interval the status describes
  headroom: number | null;     // MW, RA capacity forecast minus demand (negative = short)
  reserveRequirement: number | null;
  tightestAt: string | null;   // when the forecast margin is smallest later today
  activeAlerts: Alert[];       // most severe first; a higher EEA replaces lower ones and the EEA Watch
  dataDelayed: boolean;        // true if data is over 20 minutes old (alerts can still escalate)
};

type GridDay = {
  date: string;                // Pacific day, YYYY-MM-DD
  intervals: Interval[];       // 5-minute steps; up to 288 (276 on the spring-forward day)
  source: "outlook";
  dstGap: boolean;             // fall-back day: one hour of data is missing
  missingReports: string[];    // e.g. ["rtm_forecast"] for 2020 days
};

type Interval = {
  t: string;
  demand: number | null;             // actual, null after "now"
  demandForecastDA: number | null;   // day-ahead forecast (official, matches OASIS)
  demandForecastHA: number | null;   // hour-ahead forecast
  netDemand: number | null;          // demand minus solar and wind
  netDemandForecast: number | null;
  demandResponse: number | null;     // non-null only during events
  raCapacity: number | null;         // CAISO's resource adequacy capacity forecast
  netRaCapacity: number | null;
  reserveRequirement: number | null;
  fuel: Record<"solar" | "wind" | "geothermal" | "biomass" | "biogas" | "smallHydro" | "coal"
    | "nuclear" | "naturalGas" | "largeHydro" | "batteries" | "imports" | "other", number | null>;
  co2: Record<"biogas" | "biomass" | "naturalGas" | "coal" | "imports" | "geothermal", number | null>;
  co2Total: number | null;           // mTCO2/h
};

type Alert = {
  id: string;
  level: "flex" | "rmo" | "eea_watch" | "eea_1" | "eea_2" | "eea_3" | "other";
  label: string;               // CAISO's wording: "Flex Alert", "EEA 3", "Stage 3 Emergency"
  start: string;
  end: string | null;
  source: "caiso-alerts-api" | "curated";
  sourceUrl?: string;
  messages?: string[];
};
```

## Things the UI should know

- **Negative values are real.** Batteries are negative while charging, solar slightly negative at night.
- **Null means "no value", not zero.** Future intervals have forecasts but null actuals. Fuel mix stops at "now".
- **Status levels by alert:** EEA 1 to 3 is emergency. Flex Alert, EEA Watch and RMO are tight. `other` (e.g. Transmission Emergency) is shown but doesn't change the level.
- **Every number has a source.** Intervals are Today's Outlook telemetry and forecasts. The day-ahead forecast is official market data (same as OASIS). Label accordingly.
- **Delayed state:** show it when `state === "delayed"` or `status.level === "delayed"`. Name missing reports from `day.missingReports`, in plain words; `problems` is for logs. Never a blank chart.
- **Alerts API down:** `alerts: null` means CAISO's alerts API failed, which is not the same as no alerts. The page says "CAISO alerts didn't load, so an alert may be missing."
- **Ended alerts in live:** the alerts API lists only current and upcoming alerts, so an alert that ended earlier today isn't in the live answer. Replay has every curated alert.

## The page

- `/` is live. The server draws the first view from `getLiveGrid`; the page then asks `/api/grid` every minute and builds a `View` with `liveView` (`lib/grid/view-at.ts`). Status is worked out again in the browser against the clock, so a page that stops getting answers turns delayed.
- `/replay/{date}` is replay, prerendered for every stored day, and rendered on request for any other day back to April 10, 2018. The calendar beside the day list picks those. `/replay` opens `/replay/today`, which replays today so far from the live data, and stops at the latest reading. With no readings yet it opens Sep 6, 2022. The clock runs in the browser, and `viewAt` decides what is known at each moment.
- Moments for the event log come from `getMoments` (`lib/grid/moments.ts`), and the evening ramp from `eveningRamp` (`lib/grid/ramp.ts`).
- **Two peak numbers exist.** The 5-minute peak (from intervals) is lower than CAISO's instantaneous record. We only serve the 5-minute values.
