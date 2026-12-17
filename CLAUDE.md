# Grid Watch

Live ops console for California's power grid (CAISO). Calm on normal days, loud only under stress, with replay of past emergencies. Portfolio project for Robin Fox (design engineer). Real public data only, never mock data in production.

Read before starting any phase:
- `docs/product-brief.md`: what we're building and why
- `docs/brief.md`: stack, architecture, phases, definition of done
- `docs/design/`: design specs (written by the design session)
- `dsds/`: the design system, documented in DSDS 0.25.1 (designsystemdocspec.org). This is the doc of record for tokens, foundations, components and patterns, shown at `/design`. When a component or token changes, update its DSDS entry, run `pnpm tokens` if a token changed, and keep `pnpm dsds` passing
- `docs/data-notes.md`: what we learned about CAISO's data (written during the data spike)

## Two sessions, two roles

- **Build session (Opus 5.5):** owns `lib/`, `app/api/`, `scripts/`, `tests/`, data wiring, and deploys.
- **Design session (Fable 5.2):** owns `docs/design/`, tokens, and presentational components in `components/` built against mock props.
- Each session works in its own git worktree. Hand off through files in `docs/`, not by editing the other session's areas.
- If you're the build session and a design decision is missing, write the question into `docs/design/questions.md` and keep going with a neutral placeholder.

## Rules

- TypeScript strict. pnpm. Next.js 16 App Router.
- Tailwind v4 with our own tokens. No shadcn, no default Tailwind palette in components.
- React Aria Components for interactive controls.
- Charts are custom SVG with `d3-scale` and `d3-shape`. No chart library.
- Motion goes through the Motion library and one `useMotionPrefs` hook, so reduced motion is a single switch.
- Only our API routes call CAISO. Never from the client.
- Every CAISO response is parsed with Zod. On failure, show a "data delayed" state, never a blank or broken chart.
- Live data: fetch on request, cache 5 minutes. No cron jobs (Vercel Hobby only allows daily cron).
- Store times in UTC. Display Pacific time, always labeled.
- Label which source each number comes from (Today's Outlook is telemetry, OASIS is market data; they won't match exactly).
- Status (normal / tight / emergency) always shows a one-sentence reason. Never use color alone to show status.
- Every component handles these states: loading, normal, tight, emergency, delayed.
- Write tests for parsers and `lib/status.ts` before building UI on them.
- `pnpm dsds` passes: the reference DSDS validator in strict mode, plus our own checks (scripts/validate-dsds.mjs).
- Small commits with clear messages. The git history is part of the case study.

## Writing style for UI copy and docs

Short, plain, direct. No em dashes. No filler.
