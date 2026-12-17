# Grid Watch: build brief

Working doc for building Grid Watch in Claude Code. Product brief: docs/product-brief.md

## What we're building

A live ops console for California's power grid (CAISO). It stays calm on normal days, escalates only when the grid is under stress, and can replay past emergencies (starting with the September 2022 heat wave) at any speed.

v1 screens, all on one page:

1. Status header: normal / tight / emergency, with one plain sentence explaining why
2. Today's curves: demand and net demand vs forecast, moving "now" marker, evening ramp highlighted
3. Supply mix: what's powering the grid now and across the day
4. Emissions: current CO2 rate next to the supply mix
5. Replay: pick a past event, play it at 60x, 300x or 900x
6. Event log: alerts and notable moments for the current or replayed day

Read-only. No accounts. Desktop first, works on a phone.

## Key architecture decision: no cron for live data

Vercel Hobby only allows cron jobs once per day. Instead of polling CAISO on a schedule:

- **Live:** a server route fetches the CAISO Today's Outlook CSVs on request and caches the result for 5 minutes (`revalidate: 300` or `unstable_cache`). Every visitor shares one cached fetch, so CAISO sees at most one request per report every 5 minutes.
- **Replay:** a one-time backfill script (`scripts/backfill.ts`) writes each chosen day to `data/replay/{date}.json`, committed to the repo. Replay reads only those files, prerendered at build. No database in v1 (decided Dec 15, 2026: a day is about 100 KB, so files beat running Postgres).
- **Later, if needed:** to build our own continuous history, add a GitHub Actions schedule or upgrade to Vercel Pro. Not needed for v1.

This keeps v1 free to run and removes a whole class of failure (missed cron runs).

## Data sources

| Source | What we use it for | Access |
| --- | --- | --- |
| CAISO Today's Outlook CSVs, `https://www.caiso.com/outlook/current/{report}.csv` | Live 5-minute demand, net demand, fuel mix, CO2 | Anonymous GET, no key |
| CAISO OASIS API, `https://oasis.caiso.com/oasisapi` | Forecasts and historical data for replay | Anonymous, returns zipped CSV or XML |
| CAISO news releases and emergency notices | Flex Alert and EEA history | Manual, curated into a JSON file |
| gridstatus (Python library, open source) | Reference only: field names, report names, edge cases | Read the source on GitHub |

Notes:
- Today's Outlook is telemetry; OASIS is market output. Their numbers won't match exactly. Label the source of every number.
- First task of the data spike: find out whether Today's Outlook keeps past days as CSVs. If not, replay data comes from OASIS.
- Live alerts come from CAISO's own API, the one Today's Outlook uses: `wwwmobile.caiso.com/TodaysOutlookApi/api/EmergencyNotices/v2/ActiveEvents`. Past alerts come from a hand-curated `data/alerts.json`, sourced from CAISO's Grid Emergencies History Report.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript strict | Your default; server routes handle CAISO fetching and caching |
| Styling | Tailwind v4 with custom design tokens | Same system as your other work; no shadcn |
| Components | React Aria Components | Accessible controls for replay (slider, toggle, select) |
| Charts | Custom SVG with `d3-scale` and `d3-shape` | Full control over motion and the "now" marker. lightweight-charts is built for financial candles, not this |
| Motion | Motion (`motion/react`) | Value ticks, status escalation, curve transitions; honors reduced motion |
| Data fetching | TanStack Query | Client polling every 60s, only re-renders what changed |
| Parsing and validation | `papaparse` + Zod | CAISO CSVs change without warning; Zod catches it loudly |
| Replay storage | Static JSON in `data/replay/` | No database in v1. Add Postgres only if we keep our own continuous history |
| Tests | Vitest (parsers, status logic), Playwright (key screens) | Parsers and status rules are where bugs hide |
| Hosting | Vercel (Hobby) | Free tier works with the no-cron plan above |
| Package manager | pnpm | |

## Models

Two Claude Code sessions, each with one job. Start them with `claude --model claude-opus-5-5` and `claude --model claude-fable-5-2`, or switch inside a session with `/model`.

| Work | Model |
| --- | --- |
| Data spike, CAISO fetchers, parsers, Zod schemas | Opus 5.5 |
| API routes, caching, backfill script | Opus 5.5 |
| Tests, refactors, build and deploy fixes | Opus 5.5 |
| Wiring components to data, state handling | Opus 5.5 |
| Design system foundations and tokens, in code (color, type, spacing, status colors) | Fable 5.2 |
| Layout, visual hierarchy, status header design | Fable 5.2 |
| Chart design: curves, "now" marker, ramp highlight | Fable 5.2 |
| Motion choreography and reduced-motion behavior | Fable 5.2 |
| Design critique and accessibility passes | Fable 5.2 |
| Case study writing | Fable 5.2 |

**Handoff:** the two sessions talk through files, not chat.

- Fable writes design specs to `docs/design/<section>.md` (states, tokens used, motion rules, what each element means) and builds presentational components against mock props.
- Opus wires those components to real data and owns everything under `lib/` and `app/api/`.
- Fable reviews Opus's result with Playwright screenshots and writes fixes back into the spec.
- Use a separate git worktree per session (`git worktree add ../grid-watch-design`) so they never edit the same checkout at once.

Fable is the heavier model, so save it for design decisions and reviews. Hand anything mechanical back to Opus.

## Tools

- **Claude Code in the terminal (Warp).** Two sessions per the model split above. Use plan mode before each phase and for any schema or architecture change.
- **Design in code.** No Figma. Tokens live in Tailwind v4 `@theme` (`app/globals.css`) and `docs/design/tokens.md`. Wireframes and reviews are routes in the app or Claude Design artifacts.
- **Vercel MCP** (optional in Claude Code). Check deploys, build logs, and runtime errors without leaving the terminal.
- **Owl-Listener/designer-skills.** Design critique and accessibility passes during polish.
- **Playwright.** Screenshot checks for each screen and the reduced-motion mode.
- **GitHub.** One repo, small PRs per phase so the history reads well in the case study.

## Repo layout

```
grid-watch/
  app/
    page.tsx                # the console
    api/grid/route.ts       # cached CAISO fetch, returns normalized JSON
    api/replay/[day]/route.ts
  lib/
    caiso/                  # fetchers + parsers, one file per report
    status.ts               # normal / tight / emergency rules
  components/
    status-header/
    curves/
    supply-mix/
    replay-controls/
    event-log/
  data/
    alerts.json             # curated Flex Alert / EEA history with source URLs
    replay-days.json        # which days we backfill
    replay/                 # one JSON file per backfilled day
  scripts/
    backfill.ts             # one-time history load
  tests/
  CLAUDE.md
  docs/brief.md             # this file
  docs/design/              # Fable's specs, one file per section
```

## Data model

Defined in `lib/grid/types.ts`, documented for the UI in `docs/api.md`.

- `GridDay`: a Pacific day of 5-minute `Interval`s (demand, forecasts, net demand, RA capacity, reserve requirement, fuel mix, CO2).
- `Alert`: level (`flex` / `rmo` / `eea_watch` / `eea_1` / `eea_2` / `eea_3` / `other`), CAISO's label, start, end, source.
- `Status`: computed in code from a day, its alerts and a time, never stored.

Store times in UTC. Display in Pacific time, always labeled.

## Status rules (`lib/status.ts`, calibrated in `docs/data-notes.md`)

- **Emergency:** EEA 1, 2, or 3 in effect.
- **Tight:** Flex Alert, EEA Watch or RMO in effect, or the margin (CAISO's resource adequacy capacity forecast minus demand) is below the reserve requirement now or forecast to be within 2 hours.
- **Normal:** none of the above. A shortfall forecast further out is named in the reason.
- **Delayed:** no demand data, or the latest reading is over 20 minutes old.
- Every status shows its reason in one sentence. No status change without a stated reason.
- Never use color alone; status always has a label and an icon.

## Conventions for Claude Code

- Parse every CAISO response through Zod. On failure, show a visible "data delayed" state, never a blank chart.
- Never call CAISO from the client. Only our API routes talk to CAISO.
- One component folder per screen section, with its own story of states: loading, normal, tight, emergency, delayed.
- Replay and live use the same components. Replay only swaps the data source and the clock.
- All motion goes through one `useMotionPrefs` hook so reduced motion is a single switch.
- Write tests for parsers and `status.ts` before building UI on top of them.

## Phases and definition of done

1. **Data spike (days 1 to 2).** Fetch each live CSV, one OASIS forecast, and find historical data. Done when one full past day loads cleanly into a local script.
2. **Data layer (days 3 to 5).** Parsers, Zod schemas, cached API route, status rules, backfill of the 2020 and 2022 heat waves plus 30 normal days. Done when 20 spot-checked intervals match Today's Outlook.
3. **Live console (week 2).** Tokens, status header, curves, supply mix, emissions, live updates. Done when 5 people can say if the grid is okay in under 5 seconds.
4. **Replay and event log (weeks 2 to 3).** Simulated clock, speed controls, alerts on the timeline. Done when the heat wave plays end to end at 60x, 300x and 900x.
5. **Polish and ship (week 3).** Motion, reduced-motion mode, accessibility pass, data-delayed state, custom domain, case study on mrkitsune.com. Done when it's live and the case study is server-rendered.

## Open questions

- ~~Where does CAISO keep historical Today's Outlook data?~~ Answered: `outlook/history/{YYYYMMDD}/`, back to 2018-04-10. See docs/data-notes.md.
- How do we define "tight" in a way we can defend? Draft: headroom against CAISO's resource adequacy capacity forecast in `rtm_forecast.csv`. See docs/data-notes.md.
- Which stress days besides September 2022 are worth backfilling?
- Final name and domain.
