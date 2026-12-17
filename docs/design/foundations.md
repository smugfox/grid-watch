# Foundations

Status: approved Dec 15, 2026. Direction: C2, the rising flag (`direction.md`).

One light theme in v1. Token names describe the job, not the color, so a second theme can reuse them.

## 1. Principles

1. **One answer first.** The status and the margin come before any chart.
2. **Color means status.** Yellow and red fields are never decoration. On a normal day the only color is in the data.
3. **Louder means bigger.** Stress gains area, then weight. It never blinks.
4. **Say why, say when, say from where.** Every status has a reason. Every number has a time and a source.
5. **Never hide a gap.** Late, missing and negative values are shown as what they are.

## 2. Color

Color names here drop the `--color-` prefix. Full names are in `tokens.md`.

### Neutrals

| Token | Value | Use |
| --- | --- | --- |
| `page` | `#FAFBF8` | Page and chart background |
| `page-sunken` | `#EDF0EC` | Controls, table headers, pressed states |
| `ink` | `#101412` | Text, icons, demand line |
| `ink-muted` | `#55605B` | Sources, axis labels, secondary text |
| `line` | `#D3D9D4` | Dividers and gridlines. Decoration only |
| `line-strong` | `#7A857F` | Borders of controls |

**Focus ring.** 3px solid, 2px gap, in the text color of the surface: `ink` on page and yellow, white on red. No separate focus color.

### Status

| Level | Field token | Value | Text token | Value |
| --- | --- | --- | --- | --- |
| Normal | none (`page`) | `#FAFBF8` | `ink` | `#101412` |
| Tight | `tight` | `#FFD02B` | `on-tight` | `#101412` |
| Emergency | `emergency` | `#C81E1E` | `on-emergency` | `#FFFFFF` |
| Delayed | `page` with `delayed` stripes | `#E3E7E2` | `ink` | `#101412` |

No muted text on yellow or red. Use full-strength text there.

### Chart

| Token | On page | On red | Drawn as |
| --- | --- | --- | --- |
| `chart-demand` | `#101412` | white | 4px solid |
| `chart-demand`, forecast | `#101412` | white | 2px, dash 6 5 |
| `chart-net-demand` | `#1F5AC8` | white | 2px solid |
| `chart-net-demand`, forecast | `#1F5AC8` | white | 2px, dash 6 5. On red: round dots, 1 5 |
| `chart-capacity` | `#55605B` | white | 1.5px solid step |
| `chart-reserve` | `#DDE2DD` | `#A51616` | Band hanging below the capacity line |
| Evening ramp | `chart-net-demand` at 18% | white at 18% | The climb itself: the area between net demand and where the climb began |
| Margin | `ink` | white | 4px upright bar from demand to capacity at "now", labeled "7,483 MW to spare" |

The reserve band explains "tight": when demand enters the band, the margin is smaller than the reserve requirement. It is pale, so the capacity line above it and a label carry the meaning.

On red, color can't separate the lines. Weight, dash and direct labels do.

### Fuels

Listed in stack order, bottom to top. The order never changes, even when values do. Contrast is against `page`.

| Token | Value | Contrast |
| --- | --- | --- |
| `fuel-nuclear` | `#B8237F` | 5.6 |
| `fuel-geothermal` | `#965738` | 5.4 |
| `fuel-biomass` | `#879735` | 3.1 |
| `fuel-biogas` | `#314514` | 10.2 |
| `fuel-small-hydro` | `#32709D` | 5.1 |
| `fuel-large-hydro` | `#25367C` | 10.7 |
| `fuel-coal` | `#1F1A11` | 16.7 |
| `fuel-natural-gas` | `#56524A` | 7.5 |
| `fuel-other` | `#8C9192` | 3.1 |
| `fuel-imports` | `#8F5DCB` | 4.4 |
| `fuel-wind` | `#189F9A` | 3.1 |
| `fuel-solar` | `#D07C2B` | 3.1 |
| `fuel-batteries` | `#17772A` | 5.5 |

Solar is orange, not yellow, so it can't be read as "tight". No fuel uses red.

**Color blindness.** Measured as OKLab distance times 100, with protan, deutan and tritan vision simulated at full strength. The target is 8.

| Pairs | Smallest distance | Closest pair |
| --- | --- | --- |
| Any two of the seven large fuels | 8.4 | Natural gas and batteries (deutan) |
| Neighbors in the stack | 8.8 | Nuclear and geothermal (tritan) |
| Any two of all 13 | 1.9 | Other and wind (protan) |

The last row is the honest limit: 13 colors can't all stay apart by color alone. It is acceptable because of the data and these rules:

- The seven large fuels (solar, wind, natural gas, large hydro, nuclear, batteries, imports) carry the chart. In the 46 stored days, no small fuel passes 1,000 MW, coal peaks at 25 MW and "other" is always 0.
- A 1px `page` line separates every band.
- Large bands are labeled directly. A table beside the chart, in stack order, has the seven large fuels and one row for the six small ones. That row opens to name them.
- Text is never set in a fuel color. A swatch sits next to the name.
- Fuel colors only appear on `page`. The supply mix stays on a light panel when the screen turns red.

### Contrast

WCAG 2.1 AA needs 4.5 for body text, and 3 for large text, icons and control borders.

| Pair | Ratio | AA |
| --- | --- | --- |
| `ink` on `page` (normal) | 17.9 | Pass |
| `ink` on `page-sunken` | 16.2 | Pass |
| `ink-muted` on `page` | 6.3 | Pass |
| `ink-muted` on `page-sunken` | 5.7 | Pass |
| `on-tight` on `tight` | 12.7 | Pass |
| `on-emergency` on `emergency` | 5.7 | Pass |
| `on-emergency` on the red reserve band | 7.7 | Pass |
| `ink` on `delayed` stripes | 14.9 | Pass |
| `ink-muted` on `delayed` stripes | 5.2 | Pass |
| `line-strong` on `page` | 3.7 | Pass for controls |
| `chart-net-demand` on `page` | 6.0 | Pass |
| `chart-net-demand` on the reserve band | 4.8 | Pass |
| `chart-capacity` on `page` | 6.3 | Pass |
| `line` on `page` | 1.4 | Decoration only |
| `tight` on `page` | 1.4 | Field edge only. Icon and label carry the status |

## 3. Status without color

| Level | Icon | Label | Field | Number weight |
| --- | --- | --- | --- | --- |
| Normal | Circle with a check, outline | Normal | None | 750 |
| Tight | Triangle with "!", outline | Tight | Flag | 750 |
| Emergency, EEA 1 | Octagon with "!", solid | Emergency | Flag | 750 |
| Emergency, EEA 2 and 3 | Octagon with "!", solid | Emergency | Whole screen | 750 |
| Delayed | Dashed circle with clock hands | Delayed | Striped flag | 750 |

- In black and white, the level still reads from icon shape, word and field size.
- Every active alert is named with CAISO's wording ("EEA 3", "Stage 3 Emergency"). The most severe comes first.
- "Whole screen" means the page background and the curves. Supply mix, emissions and the event log sit on `page` panels.
- **Late data can overlap any level.** If `dataDelayed` is true but an alert holds the level at tight or emergency, keep the field and add a `page` strip above it: clock icon, "Data is 25 minutes late. Last update 5:05 pm PT."
- **One failed report** gets the same strip, naming what is missing. The level doesn't change.
- **Loading:** no field, no icon, the word "Loading" and an empty space the size of the number. Never show a level before we know it.
- **Replay:** the word "Replay" and the date stay visible at every level, so a red screen from 2022 can't be mistaken for today.

## 4. Typography

**Archivo**, variable weight and width. Open license (OFL), free, self-hosted. One family for everything, always with tabular figures. Its tabular figures were checked in the font file.

| Token | Size | Line height | Weight | Use |
| --- | --- | --- | --- | --- |
| `text-glance` | 72px to 272px, fluid | 0.95 | 750, width 76% | The one number |
| `text-level` | 30px to 52px, fluid | 1.1 | 700 | Normal, Tight, Emergency, Delayed |
| `text-figure` | 32px | 1.1 | 650, width 88% | Section numbers, such as the CO2 rate |
| `text-heading` | 22px | 1.25 | 700 | Section titles |
| `text-reason` | 18px to 24px, fluid | 1.4 | 450 | The status sentence |
| `text-body` | 16px | 1.5 | 400 | Body, lists, controls |
| `text-small` | 14px | 1.4 | 400 | Sources, times |
| `text-axis` | 13px | 1.2 | 450 | Chart labels. Nothing smaller |

**The glance number** is the margin, forecast capacity minus demand. Its size is `clamp(4.5rem, min(26vw, 30vh), 17rem)`: about 101px on a 390px phone and 270px on a 1440 by 900 laptop. The unit and what it counts ("MW to spare") stack beside it at 17% of the size, with the last line on the number's baseline.

- It is never wider than its column: cap it at 30% of the column's width.
- The words beside it: "MW to spare", "MW over forecast capacity" when demand is higher, or "MW in use" on days with no capacity forecast (2020), with a line saying why. The exact wording, "below forecast capacity", stays in the reason.
- With no data at all, show "No data" at `text-level` size.

A number never breaks from its unit, or a time from "pm PT". Join them with non-breaking spaces.

Line length: 46 characters for the reason on a phone, 70 at most on desktop.

## 5. Space and layout

- **Scale (px):** 4, 8, 12, 16, 24, 32, 48, 64, 96. Nothing between.
- **Desktop, 1080px and up:** 12 columns, 24px gutters, 64px side margins, content up to 1440px. Fields run the full width of the window.
- **Tablet, 720 to 1079px:** 8 columns, 24px gutters, 32px margins.
- **Phone, under 720px:** 4 columns, 16px gutters, 16px margins.
- **Density:** the flag is roomy and everything below it is compact. List rows are 32px, and 44px when they can be tapped. Use 48px between sections, and 12px between a title and its content.
- **Radius:** 0. The one exception is the round slider thumb.
- **Borders:** 1px `line` between sections and rows. No boxes around sections on a normal day.
- **Elevation:** none, no shadows. Menus and tooltips use `page` with a 1px `ink` border.

## 6. Iconography

- **Status icons:** our own set of four, drawn for this project. 24px grid, 2px strokes, square ends. The emergency icon is solid so it is the heaviest.
- **Other icons:** Lucide (ISC license, free) at a 2px stroke. Only for controls such as play, pause and close.
- **Sizes:** 16px in text, 20px in controls, 24px in lists. Status icons are 1.1 times the label size.
- Status icons always sit beside their word. Icon-only buttons need an accessible name and a 44px target.

## 7. Data display

### Numbers

| Kind | Rule | Example |
| --- | --- | --- |
| Power | Whole MW with commas. Never GW | 50,418 MW |
| Emissions | Whole number, with the unit spelled out. Never mTCO2/h | 16,310 metric tons of CO2 per hour |
| Share | Whole percent. Under 1 says so | 52%, <1% |
| Margin | No minus sign. Use "below" or "above" | 2,322 MW above forecast capacity |
| Negative | A real minus sign (U+2212), plus a word | Charging, −1,917 MW |
| Zero | A value, so show it | 0 MW |
| Null | Never 0, never blank | No data |

**Negative values.** Charging batteries and exports both draw below the zero line in their usual fuel color. The words are "charging" for batteries and "exporting" for imports. In the supply table they take the place of the share. CO2 from imports can be negative too. Slightly negative solar at night draws as it is, with no special word.

**Shares** are of total supply, counting positive values only. Say so beside the list.

### Time

- Always Pacific and always labeled: "6:05 pm PT". This matches `formatPacificTime`.
- Ranges carry one label: "4:00 to 9:00 pm PT".
- Any day but today includes the date: "Sep 6, 2022, 5:30 pm PT".
- A chart axis says "PT" once, at its left end.

### Charts

- **Axes:** ticks at 6 am, noon and 6 pm on a phone, every 3 hours on desktop. Four or five horizontal gridlines, 1px `line`, with MW labels in a gutter to the left, so lines never cross them. The top one carries the unit.
- **Baseline:** the supply mix always includes zero, drawn as a 1.5px `ink` line. The curves may start higher, since they compare lines. If so, the lowest label shows the starting value.
- **Now:** a 1px vertical `ink` line, full height, with a 12px dot where it meets demand. Its label is the time.
- **Past and forecast:** solid is measured, dashed is forecast. Only forecasts appear to the right of "now".
- **Which forecast:** hour-ahead if there is one, otherwise day-ahead. The label says which.
- **Gaps:** break the line. Never connect across missing values. Label a long gap "No data".
- **Text size:** chart text stays at `text-axis` on every screen. Draw charts at their real pixel width, never scale the SVG down.
- **Labels:** name lines directly. Use a legend only where direct labels don't fit.

### Sources

One `text-small` line in `ink-muted` under each section, in full-strength text on yellow and red:

- "Source: CAISO Today's Outlook, 5:30 pm PT"
- "Day-ahead forecast: CAISO, same as OASIS"
- "Forecast capacity: CAISO resource adequacy capacity forecast"
- "Alert: CAISO Grid Emergencies History Report"

The page always says it is not an official CAISO product.

## 8. Motion

| Token | Duration | Easing | Use |
| --- | --- | --- | --- |
| `motion-tick` | 240ms | `ease-out` | A number counts to its new value |
| `motion-chart` | 400ms | `ease-out` | Lines extend, the now marker moves |
| `motion-raise` | 600ms | `ease-out` | The flag rises to a higher level |
| `motion-lower` | 400ms | `ease-in-out` | The flag sinks to a lower level |

`ease-out` is `cubic-bezier(0.2, 0, 0, 1)`. `ease-in-out` is `cubic-bezier(0.4, 0, 0.2, 1)`.

- **A tick** means new data arrived. The big number, "In use", "Forecast peak" and the emissions figure count to their new value. Numbers in sentences and tables change at once. When "to spare" becomes "over", the count starts from zero.
- **A rising field** means things got worse. It fills from the bottom edge up, once. For EEA 2 and 3 it starts at the bottom of the screen and covers the chart too.
- **A sinking field** means things eased. The color goes back down the way it came, faster than it rose.
- **Only time moves the field.** It moves live and while replay plays. Dragging, picking a time or a day, and opening the page change it at once.
- Late data is not a worse grid, so delayed neither rises nor sinks.
- **The marker moving** means time passed. The lines extend with it. In replay it moves at a steady speed, and each move takes a second at most. If the axis changes, everything moves to the new axis at once.
- Nothing loops, pulses, shakes or flashes, even in an emergency.
- The old page and the new page are both drawn in full, and only the edge between them moves. Text is always on its own color, so it never crosses a low-contrast moment.

**Reduced motion.** One switch, `useMotionPrefs`. Numbers, fields and lines change at once, and the marker steps from interval to interval. Nothing is lost, because icon, word and field size already carry the meaning.

**Screen readers.** A change of level is announced: politely for normal, tight and delayed, at once for emergency. Number ticks are not announced.

## 9. Voice

- Short and plain. One idea per sentence.
- No em dashes, exclamation marks or jokes.
- State the fact, then the number, then the time.
- Use CAISO's name for an alert, exactly.
- Don't tell people to panic, or not to. Don't predict. CAISO forecasts, we report.
- Say "demand" and "forecast capacity", not "load" and "RA".

**Example reasons.** These come from `getStatus` running on stored days, unless marked.

- **Normal:** "Demand is 38,352 MW below forecast capacity, with a forecast peak of 32,412 MW at 7:05 pm PT."
- **Normal, risk later:** "Demand is 15,639 MW below forecast capacity, but the margin is forecast to fall below reserves at 3:05 pm PT."
- **Normal, no capacity data:** "No capacity forecast for this day, so status comes from CAISO alerts only."
- **Tight, alert:** "Flex Alert in effect until 9:00 pm PT. Demand is 7,483 MW below forecast capacity."
- **Tight, numbers:** "Demand is 930 MW below forecast capacity, less than the 2,674 MW reserve requirement."
- **Emergency:** "EEA 3 in effect until 8:00 pm PT. Demand is 2,322 MW above forecast capacity."
- **Emergency, 2020:** "Stage 2 Emergency in effect until 9:00 pm PT."
- **Delayed (simulated):** "CAISO data is 25 minutes behind. Last update 2:35 pm PT."

**Not like this:** "Grid under severe strain!", "All systems go", "Critical load event detected".

## 10. Favicon

The chart, as small as it gets: power use dips at midday, climbs in the evening, and ends at the "now" point. White on an ink square, so it holds on light and dark tabs. It uses no yellow or red, because those mean tight and emergency.

The source is `app/icon.svg`. `app/favicon.ico` (16, 32 and 48px) and `app/apple-icon.png` (180px) are made from it. Change all three together.
