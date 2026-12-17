# Handoff: connect the finished page to real data

Status: ready, Dec 17, 2026. From the design session to the build session.

The page is finished and drawn from real stored days. What is left is to feed it live data, move the replay clock out of the wireframes, and put it at `/`.

## Where things are

| What | Where |
| --- | --- |
| The whole page | `components/console/console.tsx` |
| What every section receives | `View` in `components/view.ts`. Pass `null` while loading |
| A working replay | `app/wireframes/replay-console.tsx` |
| A `View` from a stored day | `app/wireframes/view-at.ts` |
| See it | `pnpm dev`, then `/wireframes`. These pages are not served in production |

Specs: `foundations.md` (rules, tokens, motion), `status-and-curves.md`, `replay-controls.md`, `supply-emissions-log-guide.md`. Read `replay-controls.md`, "Keeping it fast", before wiring replay.

## To do

1. **Answer `questions.md`.** 4 and 5 come first: the notable moments and the evening ramp should move to `lib/` with tests.
2. **Move `view-at.ts` to `lib/`** with tests. It decides what is known at a moment, so a mistake there shows the future. The wireframes can import it from its new place.
3. **Live page at `/`.** Draw the first view on the server, so Loading is rare. Then ask `/api/grid` every 60 seconds and build a new `View` from the answer.
4. **Replay page.** `replay-console.tsx` already loads days from `/api/replay/{date}`. Give it a real address, and load its controls only there.
5. **Pass `hrefs`** to `Console` for the two tabs.
6. **Take "Console coming soon" off `/`.**

## Live data

- `alerts`: from `alerts.current`, most severe first, as `status.activeAlerts` has them. `alerts: null` means the alerts API failed, which is not the same as no alerts. The design has no wording for that yet, so ask (question 6).
- `alertsInDay`: the number of alerts passed. `longestReasons`: leave out. Both only keep room in replay.
- `time`: pass one constant object, `{ runs: true }`, made outside the component. It turns on the rising color, the counting numbers and the gliding charts.
- Make a new `View` only when the answer changed. The sections redraw when it does.
- If a request fails, keep the last view and let `getStatus` call it delayed. Never blank the page.
- The design session could only test movement in replay. Please check it live, or with a test that swaps one view for a later one.

## Motion

- Nothing moves unless `TimeContext` says time is running. Dragging and picking a day never move anything.
- `useMotionPrefs` in `components/motion.ts` is the only switch. Reduced motion turns everything off there.
- A change of level is read out by screen readers, at once for an emergency. It comes from `RisingField`, so don't add a second one.

## An idea to build: the tab icon shows the level

So an emergency is noticed with the page in the background. Robin has seen the idea.

- Normal and delayed: `app/icon.svg` as it is.
- Tight: the same drawing in ink on `--color-tight`.
- Emergency: the same drawing in white on `--color-emergency`.
- Live only, never in replay. No blinking.
- Put the level in the page title too, such as "Emergency, Grid Watch", so it never relies on color alone.

## Check before shipping

- Every state: loading, normal, tight, emergency, delayed, and a 2020 day with no capacity.
- 320, 390, 768, 1080 and 1440px, with text at 100% and 125%.
- Aug 14, 2020 as well as Sep 6, 2022. Its alerts last days and its names are longer.
- Reduced motion on.

## Known limits

- On a 320px phone with text at 125%, sections can shift by a line or two in replay, and a band name can touch the time line.
- On a 390px phone, five of the 46 stored days shift by about one line: Aug 17, 2020 (text at 125%), and Jul 5, 2023, Oct 4, 2023, Jul 9, 2025 and Oct 1, 2025.
- `docs/brief.md` and `docs/product-brief.md` still say replay runs at 1x to 60x. It is 60x, 300x and 900x (question 8).
