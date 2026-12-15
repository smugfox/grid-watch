# Prompt 1, design session (Fable 5.2): design system foundations

Run in the design worktree: `cd ~/grid-watch-design && claude --model claude-fable-5-2`, then paste everything below the line.

---

Read CLAUDE.md, docs/product-brief.md, docs/api.md (the real data shapes and status levels the UI will receive) and docs/data-notes.md (what the data can and can't say). Use plan mode and show me the plan before making anything.

Goal: build the design system foundations for Grid Watch. Foundations only: no components, no wireframes, no console screens yet. Those come next, on top of this.

Context: an ops console people read at a glance. Most days the grid is calm, so the normal state should feel quiet. Stress should be unmistakable without being alarmist. It will be shown to hiring managers at real-time, ops, and climate-tech startups, so it should look like a serious tool with its own identity, not a template. No shadcn, no default Tailwind palette, no stock dashboard look.

Work in this order and stop at each checkpoint for my review:

1. **Direction** (`docs/design/direction.md`). Two or three short directions: mood, light or dark default and why, type personality, density, and how status escalates from calm to emergency. Recommend one. **Checkpoint: wait for my pick.**

2. **Foundations spec** (`docs/design/foundations.md`), for the chosen direction:
   - **Principles.** Three to five rules the rest of the system follows (for example "quiet until it matters").
   - **Color.** Neutrals and surfaces, text, borders, focus ring. Semantic status colors for normal, tight, emergency and delayed. Chart colors for demand, net demand, forecasts, capacity and reserves. One color per fuel in the supply mix (solar, wind, geothermal, biomass, biogas, small hydro, coal, nuclear, natural gas, large hydro, batteries, imports, other), distinguishable with common color blindness. List WCAG 2.1 AA contrast ratios for every text and status pairing.
   - **Status without color.** A label and an icon for each level, plus how intensity escalates (weight, motion, space), so status never depends on color alone.
   - **Typography.** Typefaces (say if any are commercial), type scale, line heights, and tabular figures for live values. How big the one number people glance at is.
   - **Space and layout.** Spacing scale, layout grid for desktop and phone, density rules, radius, borders, elevation (if any).
   - **Iconography.** Icon style and source, sizes, the status icon set.
   - **Data display.** Number formatting (MW, mTCO2/h, percentages), time labels (always "PT"), axis and gridline style, how "now", forecasts, null values and negative values (charging batteries) look, and how a source label is shown.
   - **Motion.** Durations and easings for value ticks, status changes and chart transitions. What each motion means. What reduced motion does instead.
   - **Voice.** Rules for UI copy: short, plain, no em dashes. Example status reasons for each level, written in the same style as `lib/status.ts`.
   **Checkpoint: wait for my review.**

3. **Tokens, in code.** No Figma: code is the source of truth. Name every token once and use the same names everywhere:
   - Tailwind v4 `@theme` in `app/globals.css`. Keep the existing reset that clears Tailwind's defaults.
   - `docs/design/tokens.md`: the table of names, values and what each is for.

4. **Review page.** One `/foundations` route that shows every token, the type scale with real numbers, all four status levels with label and icon, the fuel color set, and the chart color set, light and dark if both exist. It's a reference page, not the console.

Done when I've approved the direction and the foundations, and the tokens exist in CSS and docs with the same names.
