# Supply mix, emissions, event log and guide

Status: first finished version, Dec 17, 2026. Waiting for Robin's review. Motion rules are in `foundations.md`, section 8.

Components: `components/supply-mix/`, `components/emissions/`, `components/event-log/`, `components/guide/`, `components/status-chip.tsx`.

## The idea

Each section says its main point first, in words someone new to the grid can read. The detail comes after.

## Supply mix

- **Headline:** the largest source and its share, such as "Solar, 64%".
- **Table:** seven large sources in the chart's order, then one row for the six small ones. It opens. Rows never change order, so replay is easy to follow.
- **Power going out:** "charging" or "exporting" takes the place of the share.
- **Band names** go where the band covers the whole name. A band that can't hold its name has none. The table has every color.
- **Axis:** starts from the day-ahead demand forecast and always has room below zero, so it rarely changes during replay.

## Emissions

- **Headline:** the rate, with the unit spelled out.
- **Rows:** natural gas, imports, everything else, and the day's high so far, which gives the rate something to compare with.
- The chart starts at the same height as the supply chart and has the same hours, so gas and CO2 can be read together.

## Event log

- Things that happened together share one time. A level change comes first.
- Each row says what happened, then what it means.
- A level change shows the level as a chip: its color, icon and word.
- One source line for the whole section, not one per row.

## Guide

- On desktop the title and introduction sit on the left and the meanings on the right, like the event log.
- The four levels are shown as chips, so people see the color, the icon and the word together.

## Steady in replay

- Table columns have set widths, so names wrap the same way whatever the numbers are.
- Source lines keep room for the longest time of day.
- Checked at 390, 768, 1080 and 1440px with text at 125%: no section moves across Sep 6, 2022. Only the event log grows. At 320px with text at 125%, sections can move by a line or two, and a band name can touch the time line.
