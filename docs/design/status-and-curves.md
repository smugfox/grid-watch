# Status flag and curves

Status: first finished version, Dec 17, 2026. Waiting for Robin's review. Motion rules are in `foundations.md`, section 8.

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
| How full is the grid? | Only when no alert is in effect. Demand as a share of forecast capacity: now, at its fullest later that day, and at the worst of the Sep 6, 2022 emergency (105%) |
| In use, Forecast peak | Where demand is, and how high it is expected to go today |

- The number is said once at full size and once in the sentence. There is no extra caption.
- In replay, "In use now" becomes "In use", because it isn't now. Late live data does the same.

- **Why "how full":** 38,352 MW means nothing on its own, and Robin found the normal page a little empty. A first version compared megawatts to spare, with bars on both sides of a zero line. It confused people: a short bar meant trouble. A container that fills up needs no explaining, and passing 100% is visible as overflow. It takes the space alerts use. The fill uses the status colors: black for normal, yellow for tight, red for a real emergency. Tight also says the word. A forecast is never red, because only a CAISO alert makes an emergency. It is left out on days with no capacity forecast, and Sep 6, 2022 doesn't compare with itself.

## Replay slider

The line shows the level across the whole day: thin yellow for tight, taller red for emergency. Height and color both differ, so it reads without color. It comes from `getStatus`, so it also shows hours that were tight without an alert. Screen readers hear the level with the time.

## Curves

- **Margin bar:** runs from demand to capacity at the current time. If the gap is under a quarter of the chart height, its label moves above the lines. The label runs right of the bar until noon and left after. On phones it is the number alone.
- **Line names:** sit at the left of the chart and step aside while the margin bar is there. The key always has them.
- **Evening ramp:** a shaded wedge under net demand. It replaced a full-height gray block that was heavier than the data and looked like the reserves.
- **Alert rows:** the alert and what it means on the left, its times on the right, and a track under both. The track is the whole day on the chart's time axis, and the filled part is when the alert was on. The first version hung the text on each bar, which left both floating at the right edge. On phones the times go under the name and the meaning is left to the flag and the log.
- On a day with no capacity forecast there is no bar and no margin.

## Checked

- Loading, normal, tight, emergency, delayed, and emergency with no capacity data.
- Demand above capacity: Sep 6, 2022 at 6:05 pm PT, 2,322 MW over.
- Whole days in replay at 390, 768, 1080 and 1440px, with text at 125%: sections stay put.

## Next

Motion. The rising flag is built (`components/status-header/rising-field.tsx`, rules in `foundations.md` section 8). Numbers count (`components/ticking.tsx`) and charts glide (`components/chart/glide.ts`). Waiting for Robin's review.
