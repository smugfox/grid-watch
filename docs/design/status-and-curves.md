# Status flag and curves

Status: first finished version, Dec 17, 2026. Waiting for Robin's review. No motion yet.

Components: `components/status-header/`, `components/curves/`, `components/chart/plot.tsx`.

## The idea

The big number and the chart are the same fact shown twice. The number says how much power is left. The upright bar on the chart shows where that number comes from: the gap between the power in use and the power CAISO expects to have.

## Status flag

| Element | Means |
| --- | --- |
| Icon and word | The level |
| Number | Power to spare right now |
| Sentence | Why the level is what it is, from `getStatus` |
| Line under it | How to read the number |
| Alerts | Most severe first, with the top one explained |
| Power to spare, compared | Only when no alert is in effect. Bars for now, the lowest forecast later that day, and the lowest point of the Sep 6, 2022 emergency |
| In use, Forecast peak | Where demand is, and how high it is expected to go today |

- The number is said once at full size and once in the sentence. There is no extra caption.
- In replay, "In use now" becomes "In use", because it isn't now. Late live data does the same.

- **Why the comparison:** Robin found the normal page a little empty, and 38,352 MW means nothing on its own. It takes the space alerts use, so the calm page gives scale and the stressed page gives alerts. Bars stay in the text color, because color means status. It is left out on days with no capacity forecast, and Sep 6, 2022 doesn't compare with itself.

## Replay slider

The line shows the level across the whole day: thin yellow for tight, taller red for emergency. Height and color both differ, so it reads without color. It comes from `getStatus`, so it also shows hours that were tight without an alert. Screen readers hear the level with the time.

## Curves

- **Margin bar:** runs from demand to capacity at the current time. If the gap is under a quarter of the chart height, its label moves above the lines.
- **Evening ramp:** a shaded wedge under net demand. It replaced a full-height gray block that was heavier than the data and looked like the reserves.
- **Alert bars:** share the chart's time axis.
- On a day with no capacity forecast there is no bar and no margin.

## Checked

- Loading, normal, tight, emergency, delayed, and emergency with no capacity data.
- Demand above capacity: Sep 6, 2022 at 6:05 pm PT, 2,322 MW over.
- Whole days in replay at 390, 768, 1080 and 1440px, with text at 125%: sections stay put.

## Next

Motion (the rising flag, ticking numbers), then the same finish for replay controls, supply mix, emissions, event log and guide.
