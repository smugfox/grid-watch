# Prompt 2, design session (Fable 5.2): wireframes for every section and state

Run after design-01 (foundations) is approved, in the same design worktree. Paste everything below the line.

---

Read docs/design/foundations.md, docs/design/tokens.md, docs/api.md and the v1 feature list in docs/product-brief.md. Use plan mode and show me the plan first.

Goal: wireframes for every section of the console in every state, before any visual polish or component code. Use the foundation tokens for type, space and status, but keep it structural: layout, hierarchy, what each element means.

Sections (from the product brief):
1. Status header: level, one-sentence reason, active alerts with their time window.
2. Today's curves: demand and net demand vs forecast, capacity and reserves, the "now" marker, the evening ramp.
3. Supply mix: now and across the day.
4. Emissions: current CO2 rate next to the supply mix.
5. Replay: choosing a past day, play/pause, speed (1x to 60x), scrubbing.
6. Event log: alerts and notable moments for the day.

States for each section: loading, normal, tight, emergency, delayed. Use real moments from the stored replay days so the wireframes show real numbers:
- Normal: 2025-07-23, mid-afternoon.
- Tight: 2022-09-01, 5 pm PT (Flex Alert, and tight from the numbers too).
- Emergency: 2022-09-06, 5:30 pm PT (EEA 3 in effect, demand 281 MW below forecast capacity).
- Delayed: live data 25 minutes behind, and one report failing (see `problems` in docs/api.md).
- Emergency with no capacity data: 2020-08-14, 7 pm PT (Stage 3, the 2020 files have no capacity forecast).

Also show:
- The whole page at desktop width and on a phone.
- How live mode and replay mode differ on screen.
- Where each number's source label goes.

Deliver:
1. A short IA note in `docs/design/wireframes.md`: page order, what gets attention first in each state, and why.
2. Wireframes in code: a `/wireframes` route (or Claude Design artifacts if that's faster to review), one view per section and state, plus the full page at both sizes. No Figma. Build them against mock props shaped like docs/api.md so they can grow into the real components.
3. Open questions for the build session in `docs/design/questions.md`.

Checkpoint after the IA note, before drawing everything. Keep the wireframes low fidelity: structure and states, not final components or polish.
