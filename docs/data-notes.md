# CAISO data notes

Source of truth for the data layer. Written during the data spike, Dec 15, 2026. Everything here was fetched and checked, not assumed. Scripts: `scripts/spike/outlook.ts`, `scripts/spike/oasis.ts`.

## Summary

- **Live and history come from the same place.** Today's Outlook keeps every past day as CSVs, back to 2018-04-10. Replay does not need OASIS.
- **We can define "tight" from CAISO's own numbers.** `rtm_forecast.csv` has a resource adequacy (RA) capacity forecast and the reserve requirement for every 5 minutes, live and historical. On Sep 6, 2022, demand went 2,322 MW over the RA capacity forecast at 6:05 pm.
- **OASIS is only needed for official forecasts.** Its day-ahead demand forecast equals Outlook's "Day ahead forecast" column (rounded up, stepped by hour).
- **Alerts still need a curated file.** `stats.txt` has a live `gridstatus` field, but the history copy is an end-of-day snapshot, so it can't tell us when past alerts happened.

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
- gridstatus adds a `?_=<timestamp>` cache buster because CloudFront can serve stale copies. We don't add one by default: our own 5-minute cache plus CloudFront is the polite setup. Use `Last-Modified` to show "updated x min ago" and to trigger the "data delayed" state when it's older than 15 minutes. If we ever see stale copies, add the buster.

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
- **Past alerts:** `stats.txt` in history says `"Normal"` for Sep 6, 2022 (snapshot at 23:58), even though EEAs were declared that evening. No historical alert feed exists. v1 keeps `data/alerts.json`, curated from CAISO news releases with source links.
- **Live `gridstatus` values:** we've only seen `"Normal"`. We don't know the exact strings for Flex Alert or EEA levels. Look for them in `outlook.js` and in gridstatus before building status logic on it.
- **Interval start or end:** the day-ahead step pattern suggests `HH:00` closes the previous hour. For 5-minute actuals we assume `Time` is the interval start (the gridstatus convention). Not yet proven.
- **Fall-back day:** one hour of data is missing (see Time).

## Recommended changes for the data layer

- `intervals` keeps (timestamp UTC, report, metric, value, source). Add `rtm_forecast` metrics: `ra_capacity_forecast`, `net_ra_capacity_forecast`, `reserve_requirement`, `reserve_requirement_forecast`.
- **Draft "tight" rule to test in phase 2:** headroom = RA capacity forecast minus demand (or the demand forecast for the rest of the day). Tight when headroom is below the reserve requirement. Emergency stays tied to declared EEAs. Check it across the backfill so it doesn't fire on normal days.
- Backfill reads Outlook history only. 7 files per day, 5s apart, is about 35s per day, so a 40-day backfill takes about 25 minutes. Run it once and store the results.
- Parse by header name with Zod, allow optional columns, drop all-blank rows, and convert Pacific wall-clock to UTC with `America/Los_Angeles`.
