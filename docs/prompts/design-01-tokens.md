# Prompt 1, design session (Fable 5.2): tokens and visual direction

Start with: `git worktree add ../grid-watch-design`, then in that folder `claude --model claude-fable-5-2`, then paste everything below the line.

---

Read CLAUDE.md, docs/product-brief.md, docs/api.md (the real data shapes and status levels your components will receive) and docs/data-notes.md (what the data can and can't say). Use plan mode and show me the plan before making anything.

Goal: set the visual direction and token system for Grid Watch before any screens are built.

Context: this is an ops console people read at a glance. Most days the grid is calm, so the normal state should feel quiet. Stress should be unmistakable without being alarmist. It will be shown to hiring managers at real-time, ops, and climate-tech startups, so it should look like a serious tool, not a template.

1. Propose two or three short visual directions in `docs/design/direction.md`: mood, light or dark default (and why), type, density, and how status escalates. Recommend one. Wait for my pick before going further.
2. For the chosen direction, define tokens in `docs/design/tokens.md`:
   - Color: surfaces, text, borders, chart lines (demand, net demand, forecast), one color per fuel type in the supply mix, and status colors for normal / tight / emergency / delayed.
   - Status must work without color (label plus icon) and fuel colors must be distinguishable with common color blindness. Check contrast to WCAG 2.1 AA and list the ratios.
   - Type scale, including tabular numbers for live values.
   - Spacing, radius, and border scales.
   - Motion: durations and easings for value ticks, status changes, and chart transitions, plus what happens in reduced motion.
3. Build the token set in Figma with Figma Console MCP as variables (light and dark modes if we have both).
4. Write the Tailwind v4 version in `app/globals.css` using `@theme`, matching the Figma variable names.
5. Build a single `/tokens` page that shows every token, every status state, and the fuel color set side by side, so we can review it in the browser.

Don't build the real console yet. Done when I've picked a direction and the tokens exist in docs, Figma, and CSS, all with the same names.
