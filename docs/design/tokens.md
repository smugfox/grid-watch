# Tokens

Every token in `app/globals.css`, with the same name and value. The CSS is the source of truth. If you change one, change both: `/foundations` (dev only) shows a warning when they differ.

`pnpm tokens` builds this file and the CSS into `tokens/grid-watch.tokens.json` (W3C Design Tokens) and the token entries in `dsds/tokens.dsds.json`, which `/design/tokens` shows. `pnpm dsds` fails if they are out of date.

Tailwind builds utilities from the names: `--color-page` gives `bg-page`, `--text-reason` gives `text-reason`, `--spacing-4` gives `p-4`. `--stretch-*` gives `stretch-*`, and `--motion-*` gives `motion-*`. Use `--dash-*` directly, as `var(--dash-forecast)`. `bg-delayed-stripes` draws the delayed field.

Tailwind's own colors, type, spacing, breakpoints, radii, shadows and easings are cleared, so classes like `bg-red-500`, `p-5` or `rounded-lg` do nothing.

## Neutrals

| Token | Value | Use |
| --- | --- | --- |
| `--color-page` | `#fafbf8` | Page and chart background |
| `--color-page-sunken` | `#edf0ec` | Controls, table headers, pressed states |
| `--color-ink` | `#101412` | Text and icons |
| `--color-ink-muted` | `#55605b` | Sources, axis labels, secondary text. Never on yellow or red |
| `--color-line` | `#d3d9d4` | Dividers and gridlines. Decoration only |
| `--color-line-strong` | `#7a857f` | Borders of controls |

## Status

Normal has no field color on purpose.

| Token | Value | Use |
| --- | --- | --- |
| `--color-tight` | `#ffd02b` | Tight field |
| `--color-on-tight` | `#101412` | Text and icons on the tight field |
| `--color-emergency` | `#c81e1e` | Emergency field: the flag at EEA 1, the whole screen at EEA 2 and 3 |
| `--color-on-emergency` | `#ffffff` | Text, icons and all chart lines on red |
| `--color-delayed` | `#e3e7e2` | Stripes of the delayed field, over page |

## Chart

On red, every line uses `--color-on-emergency`; weight and dash tell them apart.

| Token | Value | Use |
| --- | --- | --- |
| `--color-chart-demand` | `#101412` | Demand and its forecast |
| `--color-chart-net-demand` | `#1f5ac8` | Net demand and its forecast |
| `--color-chart-capacity` | `#55605b` | Forecast capacity |
| `--color-chart-reserve` | `#dde2dd` | Reserve band below the capacity line |
| `--color-chart-reserve-on-emergency` | `#a51616` | Reserve band on red |
| `--stroke-width-demand` | `4px` | Demand, measured |
| `--stroke-width-net-demand` | `2px` | Net demand, measured |
| `--stroke-width-forecast` | `2px` | Any forecast |
| `--stroke-width-capacity` | `1.5px` | Forecast capacity, and the zero line |
| `--dash-forecast` | `6 5` | Forecast lines |
| `--dash-net-demand-on-emergency` | `1 5` | Net demand forecast on red, with round caps |

## Fuels

In stack order, bottom to top. Only use on page.

| Token | Value | Use |
| --- | --- | --- |
| `--color-fuel-nuclear` | `#b8237f` | Nuclear |
| `--color-fuel-geothermal` | `#965738` | Geothermal |
| `--color-fuel-biomass` | `#879735` | Biomass |
| `--color-fuel-biogas` | `#314514` | Biogas |
| `--color-fuel-small-hydro` | `#32709d` | Small hydro |
| `--color-fuel-large-hydro` | `#25367c` | Large hydro |
| `--color-fuel-coal` | `#1f1a11` | Coal |
| `--color-fuel-natural-gas` | `#56524a` | Natural gas |
| `--color-fuel-other` | `#8c9192` | Other |
| `--color-fuel-imports` | `#8f5dcb` | Imports, and exports below zero |
| `--color-fuel-wind` | `#189f9a` | Wind |
| `--color-fuel-solar` | `#d07c2b` | Solar |
| `--color-fuel-batteries` | `#17772a` | Batteries, and charging below zero |

## Type

Each size sets its own line height, weight and, where needed, tracking. Pair `text-glance` with `stretch-glance`, and `text-figure` with `stretch-figure`.

| Token | Value | Use |
| --- | --- | --- |
| `--font-sans` | `var(--font-archivo), system-ui, sans-serif` | Archivo, the only family. Loaded in `app/layout.tsx` |
| `--text-glance` | `clamp(4.5rem, min(26vw, 30vh), 17rem)` | The one number people glance at |
| `--text-glance--line-height` | `0.95` | Line height for `--text-glance` |
| `--text-glance--font-weight` | `750` | Font weight for `--text-glance` |
| `--text-glance--letter-spacing` | `-0.025em` | Letter spacing for `--text-glance` |
| `--text-level` | `clamp(1.875rem, 1.36rem + 2.1vw, 3.25rem)` | Normal, Tight, Emergency, Delayed |
| `--text-level--line-height` | `1.1` | Line height for `--text-level` |
| `--text-level--font-weight` | `700` | Font weight for `--text-level` |
| `--text-figure` | `2rem` | Section numbers, such as the CO2 rate |
| `--text-figure--line-height` | `1.1` | Line height for `--text-figure` |
| `--text-figure--font-weight` | `650` | Font weight for `--text-figure` |
| `--text-heading` | `1.375rem` | Section titles |
| `--text-heading--line-height` | `1.25` | Line height for `--text-heading` |
| `--text-heading--font-weight` | `700` | Font weight for `--text-heading` |
| `--text-reason` | `clamp(1.125rem, 0.985rem + 0.57vw, 1.5rem)` | The status sentence |
| `--text-reason--line-height` | `1.4` | Line height for `--text-reason` |
| `--text-reason--font-weight` | `450` | Font weight for `--text-reason` |
| `--text-body` | `1rem` | Body, lists, controls |
| `--text-body--line-height` | `1.5` | Line height for `--text-body` |
| `--text-body--font-weight` | `400` | Font weight for `--text-body` |
| `--text-small` | `0.875rem` | Sources and times |
| `--text-small--line-height` | `1.4` | Line height for `--text-small` |
| `--text-small--font-weight` | `400` | Font weight for `--text-small` |
| `--text-axis` | `0.8125rem` | Chart labels. Nothing smaller |
| `--text-axis--line-height` | `1.2` | Line height for `--text-axis` |
| `--text-axis--font-weight` | `450` | Font weight for `--text-axis` |
| `--stretch-glance` | `76%` | Width of the glance number |
| `--stretch-figure` | `88%` | Width of section numbers |
| `--font-weight-regular` | `400` | Body, and the number when data is late |
| `--font-weight-strong` | `700` | Emphasis and names in lists |

## Space and layout

Step names are multiples of 4px. Other steps don't exist.

| Token | Value | Use |
| --- | --- | --- |
| `--spacing-0` | `0px` | None |
| `--spacing-1` | `4px` | Icon to word, inside small parts |
| `--spacing-2` | `8px` | Between close items |
| `--spacing-3` | `12px` | Section title to its content |
| `--spacing-4` | `16px` | Phone margin and gutter |
| `--spacing-6` | `24px` | Desktop gutter |
| `--spacing-8` | `32px` | Tablet margin |
| `--spacing-12` | `48px` | Between sections |
| `--spacing-16` | `64px` | Desktop margin |
| `--spacing-24` | `96px` | Largest gap |
| `--spacing-row` | `32px` | Height of a list row |
| `--spacing-target` | `44px` | Smallest tap target |
| `--spacing-icon-text` | `16px` | Icon in text |
| `--spacing-icon-control` | `20px` | Icon in a control |
| `--spacing-icon-list` | `24px` | Icon in a list |
| `--breakpoint-tablet` | `45rem` | 720px and up: 8 columns |
| `--breakpoint-desktop` | `67.5rem` | 1080px and up: 12 columns |
| `--container-content` | `90rem` | Widest content, 1440px |
| `--container-reason` | `46ch` | Widest reason on a phone |
| `--container-prose` | `70ch` | Widest line of text |
| `--radius-round` | `9999px` | Slider thumb only. Everything else is square |

## Motion

Use through `useMotionPrefs` in `components/motion.ts`, which repeats these values for the Motion library. Change both together. The `motion-*` utilities turn off under reduced motion.

| Token | Value | Use |
| --- | --- | --- |
| `--motion-tick` | `240ms` | A number counts to its new value |
| `--motion-chart` | `400ms` | Lines extend, the now marker moves |
| `--motion-raise` | `600ms` | The flag rises to a higher level |
| `--motion-lower` | `400ms` | The flag sinks to a lower level |
| `--ease-out` | `cubic-bezier(0.2, 0, 0, 1)` | Ticks, charts, rising |
| `--ease-in-out` | `cubic-bezier(0.4, 0, 0.2, 1)` | Clearing |
