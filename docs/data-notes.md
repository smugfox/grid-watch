# CAISO data notes

Source of truth for the data layer. Written during the data spike and phase 2, Dec 15, 2026. Everything here was fetched and checked, not assumed. Scripts: `scripts/spike/outlook.ts`, `scripts/spike/oasis.ts`.

## Summary

- **Live and history come from the same place.** Today's Outlook keeps every past day as CSVs, back to 2018-04-10. Replay does not need OASIS.
- **We can define "tight" from CAISO's own numbers.** `rtm_forecast.csv` has a resource adequacy (RA) capacity forecast and the reserve requirement for every 5 minutes, live and historical. On Sep 6, 2022, demand went 2,322 MW over the RA capacity forecast at 6:05 pm.
- **OASIS is only needed for official forecasts.** Its day-ahead demand forecast equals Outlook's "Day ahead forecast" column (rounded up, stepped by hour).
- **Live alerts have an API; past alerts are curated.** Today's Outlook reads a CAISO alerts API we use too. There's no history endpoint, so past alerts live in `data/alerts.json`.
- **The status rule holds up.** Across 30 normal days it never cried wolf, and every stress day escalated. See "Status calibration".

## Today's Outlook

### URLs

| What | URL |
| --- | --- |
| Live | `https://www.caiso.com/outlook/current/{report}.csv` |
| Past day | `https://www.caiso.com/outlook/history/{YYYYMMDD}/{report}.csv` |
| Headline stats | `.../current/stats.txt` or `.../history/{YYYYMMDD}/stats.txt` (JSON despite the extension) |
| Data quality notes | `https://www.caiso.com/outlook/data/data-messages.json` |

Report names come from CAISO's own page script, `https://www.caiso.com/theme/js/outlook/outlook.js`, which sets `outDir` to `/outlook/current/` or `/outlook/history/{date}/` and loads files from it. Cross-checked against the gridstatus library (`gridstatus/caiso/caiso.py`, `caiso_constants.py`).

Other files the page loads that we don't use yet: `hybrids.csv`, `wind_solar_wo_hybrids.csv`, `peak_and_daily.csv`, `peak_and_daily_storage.csv`, `peak_and_daily_hybrids.csv`, `rtm_forecast_7day.csv`, `demand_YESTERDAY.csv`, `co2_YESTERDAY.csv`, `/outlook/data/co2-historical.json`.

No key, no account. Plain GET.

### Reports we use

All are "long" CSVs: one row per 5-minute interval, first column `Time`. Values are MW unless noted. Units are not in the files.

| Report | Rows | Columns |
| --- | --- | --- |
| `demand.csv` | 289 | Time, Day ahead forecast, Hour ahead forecast, Current demand, Demand response |
| `netdemand.csv` | 289 | Time, Hour ahead forecast, Current demand, Net demand, Net demand forecast, Demand response |
| `fuelsource.csv` | up to 288 | Time, Solar, Wind, Geothermal, Biomass, Biogas, Small hydro, Coal, Nuclear, Natural Gas, Large Hydro, Batteries, Imports, Other |
| `storage.csv` | up to 288 | Time, Total batteries, Stand-alone batteries, Hybrid batteries (2026). Just `Batteries` in 2022 |
| `co2.csv` | up to 288 | Time, Biogas CO2, Biomass CO2, Natural Gas CO2, Coal CO2, Imports CO2, Geothermal CO2. Unit: mTCO2/h |
| `rtm_forecast.csv` | 289 | Time (full date: `MM/DD/YYYY HH:MM`), Demand, Net Demand, Day-ahead demand forecast, Day-ahead net demand forecast, Resource adequacy capacity forecast, Net resource adequacy capacity forecast, Reserve requirement, Reserve requirement forecast, Resource adequacy credits |

Row counts:
- Demand, net demand and rtm_forecast run 00:00 to the next day's 00:00 (289 rows). Forecast columns are filled for the whole day. Actuals are blank after "now".
- Fuel mix, storage and CO2 only have rows up to the latest interval (127 rows at 10:30 am live). A finished past day has 288 rows, 00:00 to 23:55.

Units confirmed from labels in `outlook.js`: emissions in `mTCO2/h`, intensity in `mTCO2/MWh`. Power in MW.

### Values to know about

- **Negative values are real.** Batteries go negative when charging (-9,830 MW at 10:30 am today). Solar goes slightly negative at night (station load).
- **Demand response** is blank on normal days and turns on during events: on Sep 6, 2022 it's filled for 60 intervals starting at 16:10.
- **Columns change over time.** `storage.csv` went from 1 column (2022) to 3 (2026). `demand.csv` gained `Demand response` sometime after March 2022. Parse by column name, never by position, and treat missing columns as absent, not as an error.
- **`stats.txt` is a live snapshot** with about 70 fields: `CurrentSystemDemand`, `CurrentNetDemand`, `TodaysPeakDemand` (+ `TS`), `todayForecastPeakDemand` (+ `TS`), `Available_capacity`, `AvailableCapacity`, `Current_reserve`, `Required_reserve`, `renewablesPercent`, `currentCo2`, `currentCo2intensity`, `gridstatus` (e.g. `["Normal"]`), `HistoryFirstDate` (`20180410`), `slotDate`. Timestamps look like `20261215090740` (Pacific). Several fields don't agree with each other or with the CSVs (two "available capacity" fields, 39,910 vs 61,534; `CurrentNetDemandWithoutPump` 1,283 MW while net demand is 10,405). Use the CSVs for numbers. Use `stats.txt` only for `gridstatus` and the daily peak record, and only after checking it against the CSVs.
- **Peak record vs chart peak.** The record in `stats.txt` (52,061 MW at 16:57:52 on Sep 6, 2022) is an instantaneous reading. The 5-minute CSV peak that day is 51,426 MW at 16:55. Label which one we show.
- **CO2 intensity** in `stats.txt` = `currentCo2 / CurrentSystemDemand` (2,681 / 29,895 = 0.0897).
- **`data-messages.json`** lists dates with known bad data and which charts are affected (e.g. 11/08/2023 to 11/10/2023: "Some data may be inaccurate for this date due to technical issues."). Show these in replay.

### Time

- `Time` is **Pacific wall-clock**, `HH:MM`, no date and no offset. The date comes from the URL (history) or the day we fetched (live). `rtm_forecast.csv` includes the date.
- The Sep 6, 2022 peak appears at 16:55, which matches CAISO's published 4:57 pm PDT. So summer rows are PDT, winter rows PST.
- **Spring forward (2022-03-13):** still 288 rows. The `02:00` to `02:55` rows exist but are blank. Drop rows where every value is blank.
- **Fall back (2022-11-06):** still 288 rows, with only one `01:xx` hour. The repeated hour is collapsed, so one hour of real data is missing and the remaining `01:xx` rows can't be mapped to UTC with certainty. Rule for v1: treat `01:xx` on that day as PDT (first occurrence) and note the gap in the event log. Revisit if we replay a fall-back day.
- The `00:00` row at the end of the 289-row files is the next day's midnight. When storing, key it to the next day or drop it.
- We store UTC. Convert with the IANA zone `America/Los_Angeles`, never a fixed offset.

### Freshness and caching

- New intervals appear every 5 minutes. At 10:38 am Pacific the newest fuel mix row was 10:30.
- Served through CloudFront. No `Cache-Control` header. Responses carry `Last-Modified`, `ETag`, `Age` and `x-cache: Hit from cloudfront`. During the spike, `Age` was 24s and `Last-Modified` was current.
- gridstatus adds a `?_=<timestamp>` cache buster because CloudFront can serve stale copies. We don't add one by default: our own 5-minute cache plus CloudFront is the polite setup. Use `Last-Modified` to show "updated x min ago" and to show how fresh the files are. The "data delayed" state goes by the latest reading's time instead: see "How late live data arrives". If we ever see stale copies, add the buster.

## Live alerts API

Found in CAISO's page script. Today's Outlook builds its "Grid status" panel from:

```
GET https://wwwmobile.caiso.com/TodaysOutlookApi/api/EmergencyNotices/v2/ActiveEvents
{ "CurrentEventsCount": 0, "UpcommingEventsCount": 0, "InEffectEventsCount": 0,
  "CurrentEvents": [], "UpcomingEvents": [] }
```

- `UpcommingEventsCount` is misspelled in CAISO's API. Keep it.
- Each event: `EventId`, `EventType`, `EventTypeColor`, `StartDateTime_PT` and `EndDateTime_PT` (`YYYY-MM-DDTHH:MM:SS`, Pacific wall-clock), `InEffect`, `EventMessages`.
- No events were active during the spike, so the exact `EventType` strings are unconfirmed. CAISO's history report writes `Flex Alert`, `Restricted Maintenance Operations`, `EEA Watch`, `EEA1` to `EEA3` and `Transmission Emergency`. Our mapping (`lib/caiso/alerts.ts`) accepts these with or without a space, and anything unknown stays visible as `other`.
- Live only: there is no history endpoint.

## Past alerts

`data/alerts.json` is hand-curated from CAISO's **Grid Emergencies History Report** (https://www.caiso.com/documents/grid-emergencies-history-report-1998-to-present.pdf), plus the September 2022 Summer Market Performance Report and the August 2020 Final Root Cause Analysis where they add detail.

- Times are the notices' effective windows. Where CAISO cancelled early and a source says so, we use the cancellation time and add a note.
- Before 2022, CAISO used Alert, Warning and Stage 1 to 3. We keep CAISO's wording and map the level approximately (Stage n to EEA n, Alert and Warning to EEA Watch). CAISO publishes no official mapping.
- Transmission Emergencies are regional, so they're stored as `other`: shown, but they don't change the system status.
- From 2023 through Oct 9, 2026 there were no Flex Alerts and no EEA 2 or 3. There was one EEA 1 (Jul 20, 2023), a few EEA Watches and many RMO days. The report's 2024 detail is incomplete (its summary counts more RMO and Transmission Emergency days than it lists), so normal days were picked from 2023 and 2025 only.

## Older files (2020)

Checked on 2020-08-14:
- `rtm_forecast.csv` returns 404, so there is no RA capacity forecast or reserve requirement. Status on these days comes from alerts only.
- `netdemand.csv` has no `Net demand forecast` column, and `demand.csv` has no `Demand response`.
- Fuel headers use different capitalization (`Natural gas`, `Large hydro`). The parser matches headers case-insensitively.

## OASIS

### URL and parameters

```
https://oasis.caiso.com/oasisapi/SingleZip
  ?resultformat=6          # CSV inside the zip
  &queryname=SLD_FCST       # demand forecast
  &version=1
  &market_run_id=DAM        # also 7DA, 2DA, RTM (needs execution_type), ACTUAL
  &startdatetime=20220906T07:00-0000
  &enddatetime=20220907T07:00-0000
```

- Times are **UTC**, format `YYYYMMDDTHH:MM-0000`. The `:` must stay literal, not URL-encoded. One Pacific day in summer is `T07:00` to `T07:00` the next day.
- The response is always a zip. **Errors come back as `200 OK` with an `.xml` file inside** (e.g. `INVALID_REQUEST.xml`, `ERR_CODE 1002 Invalid datetime format`). Check the file name before parsing. Don't cache error zips.
- Rate limit: about one request every 5 seconds. gridstatus waits 5s between calls and backs off on HTTP 429. Our spike spaces every CAISO request 5s apart.

### SLD_FCST DAM for 2022-09-06

- One CSV, 696 rows: 24 hours x 29 areas.
- Columns: INTERVALSTARTTIME_GMT, INTERVALENDTIME_GMT, LOAD_TYPE, OPR_DT, OPR_HR, OPR_INTERVAL, MARKET_RUN_ID, TAC_AREA_NAME, LABEL, XML_DATA_ITEM, POS, MW, EXECUTION_TYPE, GROUP.
- Filter `TAC_AREA_NAME = "CA ISO-TAC"` for the whole system (24 rows). `XML_DATA_ITEM = SYS_FCST_DA_MW`, `LABEL = Demand Forecast Day Ahead`.
- `OPR_HR` is hour ending, 1 to 24, Pacific operating day. Times are ISO with offset (`2022-09-06T07:00:00-00:00`).
- Peak forecast: 51,144.18 MW for hour ending 18 (5 to 6 pm PDT). Actual peak was higher.
- Rows are not sorted. Sort by `INTERVALSTARTTIME_GMT`.

### How OASIS and Outlook line up

Outlook's `Day ahead forecast` column **is** the OASIS DAM forecast, rounded up to a whole MW and repeated for each 5-minute row of the hour. The `HH:00` row carries the hour that just ended: Outlook `16:00` = 49,584 = OASIS hour ending 16 (49,583.3), and `16:05` to `17:00` = 50,906 = hour ending 17 (50,905.79). So for day-ahead forecasts we can use Outlook alone and cite OASIS as the official source.

The actuals (current demand, fuel mix) are telemetry and won't match OASIS market data exactly. Keep the source label on every number.

## What failed or is still open

- **First OASIS call failed** with `ERR_CODE 1002` because my time format dropped the minutes (`T07-0000`). Fixed. Left here because it shows how OASIS reports errors.
- **Past alerts:** `stats.txt` in history says `"Normal"` for Sep 6, 2022 (snapshot at 23:58), even though EEAs were declared that evening. Solved with `data/alerts.json` (see "Past alerts").
- **Live alert wording:** unconfirmed until CAISO next issues a notice. Check `/api/grid` then and adjust `alertLevel()` if needed.
- **Interval start or end:** the day-ahead step pattern suggests `HH:00` closes the previous hour. For 5-minute actuals we assume `Time` is the interval start (the gridstatus convention). Not yet proven.
- **Fall-back day:** one hour of data is missing (see Time).

## Status calibration

Rule (`lib/status.ts`): emergency on EEA 1 to 3; tight on Flex Alert, EEA Watch or RMO, or when the margin (RA capacity forecast minus demand) is below the reserve requirement now or forecast to be within 2 hours; delayed when demand data is missing or its latest reading is over 20 minutes old (raised from 15 on Dec 17, see "How late live data arrives"). Tested by `scripts/calibrate-status.ts`, which runs status at every 5-minute step of all 46 stored days.

Results, Dec 15, 2026:

- **30 normal days (2023 and 2025): zero false "tight"** from the numbers. Smallest margins above reserves: 1,451 MW (Mar 22, 2023), 1,483 MW (Feb 15, 2023), 1,958 MW (Aug 23, 2023). Winter margins run thinner than summer ones, probably because of planned maintenance.
- **Sep 2022 heat wave:** the numbers alone go tight on 8 of 10 days, starting 1:05 to 5:05 pm, which matches CAISO's 4 to 9 pm alert windows. The deepest shortfall was 8,524 MW below reserves on Sep 5.
- **Not caught by numbers alone:** Sep 2 and Sep 9, 2022 (margins stayed 786 and 1,889 MW above reserves) and the Jul 20, 2023 EEA 1 (3,011 MW above). On those days alerts carry the status. Both inputs are needed.
- **Aug 2020:** no capacity forecast exists, so status comes from alerts alone, and the reason says so.

First version looked ahead to the end of the day and marked stress days tight from midnight. Changed to a 2-hour lookahead: further out, the level stays normal and the reason names when the shortfall is expected.

## Spot check

`scripts/spot-check.ts` compares 20 random stored values with the raw CAISO CSVs using its own reader and time conversion. Seeds 4217 and 90210 both passed 20 of 20, across 2020, 2022, 2023 and 2025 and nine fields (demand, day-ahead forecast, net demand, solar, wind, gas, imports, gas CO2, RA capacity).

## Storage

46 days in `data/replay/` take 6.8 MB (about 150 KB per day, uncompressed). Served gzipped and prerendered. If the repo or payload gets heavy, switch to a columnar layout (one array per field), which should cut it by about two thirds.

## How late live data arrives (Dec 17, 2026)

Seen on the first live run: at 17:17 UTC, CAISO's current files had `Last-Modified` 17:09 and their latest reading was 17:05. So a reading is already about 12 minutes old when we fetch it. CAISO stamps a reading with the start of its 5-minute interval and publishes a few minutes after it ends, and CloudFront can hold a copy a little longer. Our shared cache adds up to 5 minutes, and the page asks once a minute.

With the 15-minute rule, an ordinary day would flicker to delayed. The rule is now 20 minutes after the latest reading's time (`STALE_AFTER_MINUTES` in `lib/status.ts`). That still catches a real outage within about one missed publish. If live days still show delayed often, measure the gap between reading time and `Last-Modified` over a day before raising it again.

## Capacity forecast history and the day-level index (Dec 17, 2026)

- `rtm_forecast.csv` history starts on **Aug 6, 2021** (404 before, and on a few days that first month). So a day's level can come from CAISO's numbers only from then on. Earlier days, including all of 2018 to 2020, can only be tight or emergency through alerts, and we only have alerts for the stored days.
- `rtm_forecast.csv` repeats demand and the day-ahead forecast next to capacity and the reserve requirement. That is everything `getStatus` needs, so `scripts/build-day-index.ts` reads one file per day (about 1,950 days, 1.5s apart) and writes each day's worst level to `data/day-index.json`. Stored days use their full data and curated alerts instead. `tests/day-index.test.ts` checks the one-file day gives the same level as the full day.
- The replay calendar marks days from that file. Days after its `through` date stay unmarked until the script runs again; files are cached, so a rerun only fetches the new days.
- Days newer than the file's `through` date are worked out on request: `/api/day-levels/{YYYY-MM}` reads each missing day's `rtm_forecast.csv` once and keeps its level in the shared cache for good (`lib/grid/day-levels.ts`). The calendar asks only for months past `through`, so the script never needs rerunning. A failed day isn't cached, and the month's response is then sent with no-store so it's retried.

## Checking emergencies against CAISO's full list (Dec 17, 2026)

- CAISO's Grid Emergencies History Report (1998 to present, revised Oct 9, 2026) lists every emergency. Since 2018 there are 14 emergency days: Stage 2 or 3 on Aug 14, 15, 17 and 18 and Sep 5 and 6, 2020, Stage 2 on Jul 9, 2021, EEA 1 to 3 on Aug 31 and Sep 5 to 9, 2022, and EEA 1 on Jul 20, 2023. None since. Stage 1 doesn't appear after 2001.
- The three we were missing (Sep 5 and 6, 2020 and Jul 9, 2021) are now stored replay days, with every notice the report lists for them in `data/alerts.json`. Stage 2 maps to `eea_2`, Alert and Warning to `eea_watch`, as for Aug 2020.
- So every emergency since 2018 is a stored day, and the calendar's emergency marks are complete. Days marked from the numbers alone can only be tight; that's right as long as no new emergency is declared. A new one needs adding to `data/alerts.json` and `data/replay-days.json`, like these.
