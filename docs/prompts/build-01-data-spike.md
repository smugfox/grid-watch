# Prompt 1, build session (Opus 5.5): data spike

No setup needed. Scripts identify themselves to CAISO with a URL, not an email.

Start with: `claude --model claude-opus-5-5`, and paste everything below the line.

---

Read CLAUDE.md, docs/product-brief.md, and docs/brief.md. Use plan mode and show me the plan before writing code.

Goal: find out exactly what CAISO data we can get and how, before we build anything. No UI in this step.

1. Scaffold the project: Next.js 16 App Router, TypeScript strict, Tailwind v4, pnpm. Add `tsx`, `zod`, and `papaparse`. Make sure `.env.local` is gitignored. Commit.
2. Find the exact Today's Outlook CSV report names under `https://www.caiso.com/outlook/current/`. Check the network requests made by https://www.caiso.com/todays-outlook and the CAISO module in the open-source gridstatus repo on GitHub. Don't guess names.
3. Write `scripts/spike/outlook.ts` that fetches each live report we need (demand, demand forecast, net demand, fuel mix / supply, CO2), parses it, and prints the first and last rows plus the column names and units.
4. Find whether CAISO keeps past days of Today's Outlook data (for example a history path by date). Try it for 2022-09-06. If it doesn't exist, find the OASIS API queries that give us demand, forecast, and fuel mix for that day.
5. Write `scripts/spike/oasis.ts` that pulls one demand forecast from the OASIS API and unzips and parses it.
6. Write everything we learned to `docs/data-notes.md`: every URL, column names, units, time zones, update timing, quirks, and anything that failed. This file is the source of truth for the data layer.

Rules:
- Send a descriptive User-Agent: `grid-watch/0.1 (portfolio project; +https://mrkitsune.com)`. Define it once in a shared module. If `CONTACT_EMAIL` is set in the environment, append `; contact: <email>`. It's optional, so never require it.
- Keep requests slow and few. Cache responses to `scripts/spike/.cache/` (gitignored) so reruns don't hit CAISO.
- If something doesn't work, say so in data-notes.md. Don't paper over it.

Done when: one full past day (2022-09-06) and today's live data both load cleanly from scripts, and docs/data-notes.md is complete.
