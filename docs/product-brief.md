# Grid Watch product brief

Dec 15, 2026 · @Robin

## Summary

Grid Watch is a live ops console for California's power grid that stays quiet on normal days, gets loud only when the grid is under stress, and can replay past emergencies so you can see what stress actually looks like.

It pulls five-minute demand, supply mix, net demand, and emissions straight from CAISO, the operator that runs most of California's grid. Most of the time things are calm. California went nearly four years without a Flex Alert. So the product has two modes: a live view built for a fast glance, and a replay mode that steps through real stress events like the September 2022 heat wave, minute by minute.

Grid Watch is a portfolio project built on real public data. It shows real-time data UI, motion that carries meaning, and alert design that people trust because it doesn't cry wolf.

## Problem

Grid data is public and updates every five minutes, but it's hard to answer the one question people care about: is the grid okay right now, and if not, how bad is it?

- **Numbers without meaning.** "38,412 MW" means nothing unless you know today's forecast peak, available capacity, and what a normal day looks like.
- **The key metric is hidden.** Net demand (demand minus solar and wind) drives evening stress, but most views lead with total demand.
- **Alerts live in other places.** Flex Alerts and Energy Emergency Alerts go out through apps, email, social media, and news releases, separate from the data that explains them.
- **Stress is rare.** On most days nothing happens, so a live-only dashboard never shows how it behaves when it matters.

## Existing tools and where we fit

Good grid dashboards already exist, including CAISO's own. Grid Watch won't beat them on coverage. It wins on one question answered at a glance, alerts tied to the data behind them, and a replay mode none of them offer.

| Tool | Price | Does well | Gap we can use |
| --- | --- | --- | --- |
| CAISO Today's Outlook | Free | The official source: demand vs forecast, supply mix, renewables, and emissions in 5-minute steps | A set of separate chart pages; you assemble the picture yourself |
| ISO Today app | Free | CAISO's mobile app with grid conditions, prices, renewables, and alert notifications | Built for notifications, not for understanding why the grid is tight |
| GridStatus | Free dashboards, paid tiers | Covers every major US grid operator, with price maps, alerts, analyst commentary, and an open-source Python library; used in real control rooms | Built for energy professionals and traders, so dense and market-focused |
| EIA Hourly Electric Grid Monitor | Free | Hourly demand and generation for every balancing authority in the Lower 48, with custom dashboards | Hourly, not five-minute, and national in scope |

### Our angle

1. **One answer first.** A single status at the top (normal, tight, or emergency) with the reason in plain words, before any chart.
2. **Net demand front and center.** Lead with the number that actually drives evening stress.
3. **Alerts tied to data.** When a Flex Alert or EEA is active, show it on the same timeline as the demand and supply that caused it.
4. **Replay.** Step through past stress events at any speed, so the product can show what it does in an emergency on any day of the year.
5. **Craft.** Motion that means something: values ticking, a status escalating, the solar drop-off at sunset.

Sources: [CAISO Today's Outlook](https://www.caiso.com/todays-outlook), [ISO Today](https://apps.apple.com/us/app/iso-today/id596881268), [GridStatus docs](https://docs.gridstatus.io/llms.txt), [Canary Media on GridStatus](https://www.canarymedia.com/articles/clean-energy/grid-status-lands-8m-to-expand-its-open-source-mapping-of-the-us-grid), [EIA Hourly Electric Grid Monitor](https://www.eia.gov/tools/faqs/faq.php?id=100&t=1)

## Users

The product is designed for curious Californians and energy-literate people, but the real audience is hiring managers.

- **Californians on hot days** who want to know if the grid is actually in trouble, beyond the headlines.
- **Energy-curious people** like journalists, students, and climate-tech workers who want to understand the evening ramp and the shift to renewables.
- **Hiring managers at real-time, ops, and climate-tech startups.** They should see in 30 seconds that you can design dense live data that stays readable, and an alert system people trust.

## What it does (v1)

v1 is one main console plus a replay mode, read-only, with no accounts.

1. **Status header.** Normal, tight, or emergency, with one plain sentence on why ("Net demand is 4% below available capacity, peak expected at 7:10 pm"). Any active Flex Alert or EEA shows here with its level and time window.
2. **Today's curves.** Demand and net demand against forecast for the whole day, with a "now" marker that moves every five minutes and the evening ramp highlighted.
3. **Supply mix.** What's powering the grid right now (solar, wind, gas, imports, batteries, and others), plus how it changed over the day.
4. **Emissions.** Current CO2 rate next to the supply mix, so the link between the two is obvious.
5. **Replay.** Pick a past event, like the September 2022 heat wave, and play it back at 60x, 300x or 900x speed. The whole console behaves as if it were that day, alerts included.
6. **Event log.** A timeline of alerts and notable moments (daily peak, renewable records, alert start and end) for the current day or the replayed one.

## Out of scope for v1

- Other grid operators (ERCOT, PJM, and the rest)
- Wholesale prices and locational price maps
- Accounts, push alerts, or email notifications
- Maps of power plants or transmission lines
- Forecasting of our own (we show CAISO's forecasts only)
- A native mobile app (the web app should still work well on a phone)

## Data sources and pipeline

All grid data comes straight from CAISO, free and with no API key or account.

**Sources**

- **Today's Outlook CSV feeds** at `caiso.com/outlook/current/{report}.csv`: five-minute fuel mix, demand, net demand, and CO2 for the current day. This is the main live source. ([profile](https://apis.io/providers/caiso/))
- **OASIS API** at `oasis.caiso.com/oasisapi`: official market data, including demand forecasts and renewables forecasts, as zipped CSV or XML. Use it for forecasts and history. ([CAISO developer portal](https://www.caiso.com/systems-applications/developer-portal))
- **Alerts:** CAISO announces Flex Alerts and EEAs through Today's Outlook, the ISO Today app, email, news releases, and social media. Today's Outlook reads live alerts from a CAISO API we can use too. Past alerts come from a curated history based on CAISO's Grid Emergencies History Report. ([emergency notifications](https://www.caiso.com/documents/emergency-notifications-fact-sheet.pdf))
- **Reference:** the open-source [gridstatus](https://docs.gridstatus.io/llms.txt) Python library already wraps these CAISO sources and is a good place to check field names and edge cases.

Today's Outlook is telemetry and OASIS is market output, so [their numbers don't match exactly](https://www.caiso.com/Documents/OASIS-Frequently-Asked-Questions.pdf). The app labels which source each number comes from.

**Pipeline**

1. A server route fetches the Today's Outlook CSVs on request and caches the result for five minutes, so CAISO sees at most one request per report every five minutes. No cron (Vercel Hobby only allows daily cron).
2. Parse each response with Zod. A one-time backfill script stores historical days as JSON files in the repo. No database in v1.
3. Pull forecasts from OASIS on request, cached the same way.
4. Compute derived values: status level, headroom against capacity, ramp rate, and daily records.
5. The client polls our API every minute and animates only the values that changed.
6. Replay reads stored history for a chosen day and plays it through the same UI on a simulated clock.

**Backfill:** load the stress days we want to replay (starting with September 2022) plus at least 30 normal days for comparison.

**Stack:** Next.js, TypeScript, static JSON for replay history, TanStack Query, custom SVG with d3-scale and d3-shape, React Aria Components, Tailwind v4 with custom tokens, hosted on Vercel.

## Success metrics

The product metrics prove the console is fresh, accurate, and readable. The portfolio metrics prove the project did its job. All targets are proposals to adjust once real data is flowing.

| Metric | Target | How we check |
| --- | --- | --- |
| Data freshness | Live values no more than 10 minutes behind CAISO | Compare our latest interval to the Today's Outlook page |
| Accuracy | Our values match Today's Outlook for 20 random intervals | Manual spot check |
| Glance test | A first-time viewer can say whether the grid is okay in under 5 seconds | Hallway test with 5 people |
| No false alarms | The status never reads "tight" or "emergency" without a stated reason | Review status changes across the backfill |
| Replay | The September 2022 heat wave plays end to end, alerts included | Watch it at each speed |
| Motion | Smooth updates, with a working reduced-motion mode | Profiler pass and the OS reduced-motion setting |
| Accessibility | Full keyboard use; WCAG 2.1 AA contrast; status never shown by color alone | Keyboard-only pass and an automated audit |
| Shipped | Live on a custom domain | It loads |
| Case study | Published on mrkitsune.com, server-rendered so scrapers can read it | Fetch the page and see the content |
| Used in the search | Linked in outreach to real-time, ops, and climate-tech startups | Count of applications that include it |

## Risks and open questions

- **Historical data access.** Resolved: Today's Outlook keeps past days as CSVs back to 2018, so replay doesn't need OASIS. See docs/data-notes.md.
- **Alerts.** Resolved: live alerts from CAISO's Today's Outlook API, past alerts hand-curated from CAISO's Grid Emergencies History Report. The exact live EventType strings are still unconfirmed because no alert has run since we found the API.
- **Status thresholds.** Resolved: "tight" means the margin against CAISO's own resource adequacy capacity forecast is below its reserve requirement, now or within 2 hours. Checked against past stress and normal days in docs/data-notes.md.
- **Unofficial data.** Today's Outlook points to OASIS for official data. The app needs a clear note that it isn't an official CAISO product.
- **Feed changes.** CAISO can rename or move CSVs without warning. Add a health check and a visible "data delayed" state.
- **Fair use.** Poll at most every five minutes and cache everything. Never call CAISO from the client.
- **Scheduling.** Resolved: Vercel Hobby only allows daily cron, so live data is fetched on request and cached. If we later want our own continuous history, add a GitHub Actions schedule or move to Vercel Pro.
- **Name.** Grid Watch is a working name.

## Milestones

The plan is about three weeks, in five phases. Each phase ends with a check before the next one starts.

1. **Data spike (days 1 to 2).** Fetch the live CSVs and an OASIS forecast, and find where historical days live. Done when one full past day loads cleanly.
2. **Pipeline and backfill (days 3 to 5).** Parsers, status rules, the cached live API, and the backfill of past stress days. Done when the accuracy spot check passes.
3. **Live console (week 2).** Status header, today's curves, supply mix, and emissions, with live updates. Done when the glance test passes.
4. **Replay and event log (weeks 2 to 3).** The simulated clock, speed controls, and alerts on the timeline. Done when the heat wave plays end to end.
5. **Polish and ship (week 3).** Motion, reduced-motion mode, accessibility, the data-delayed state, a custom domain, and the case study.
