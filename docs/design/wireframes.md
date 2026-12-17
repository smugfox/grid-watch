# Wireframes: information architecture

Status: approved by Robin, Dec 17, 2026. Drawn at `/wireframes` (dev only).

## The idea

The page answers three questions in order: is the grid okay, what is making it so, and what happened today. Live and replay are the same page. Only the clock and the data change.

## Page order

1. **Mode bar.** Live or Replay, the date and the clock. Stays at the top while scrolling.
2. **Status flag.** Level, margin, reason, active alerts.
3. **Today's curves.** Why the margin is what it is.
4. **Supply mix, with emissions beside it.** What is meeting demand, and what that emits.
5. **Event log.** How the day got here.
6. **How to read this page.** Plain meanings for the levels, words and alerts.
7. **Footer.** Sources, and "Not an official CAISO product."

Curves come before supply because the margin in the flag is the gap between two lines on that chart. The log comes last because it explains the past, not the present.

## Desktop

```
+--------------------------------------------------------------+
| Grid Watch   [Live] [Replay]            Jul 23, 3:00 pm PT   |
+--------------------------------------------------------------+
| (ok) Normal                          | Alerts                |
|                                      | None in effect        |
| 38,352 MW                            |                       |
| below forecast capacity              | Forecast peak         |
| Reason sentence.                     | 32,412 MW, 7:05 pm PT |
| Source                               |                       |
+--------------------------------------------------------------+
| Today's curves                                               |
|   capacity line, reserve band, demand, net demand,           |
|   evening ramp, now marker                                   |
|   alert windows on the same time axis                        |
| Source                                                       |
+--------------------------------------+-----------------------+
| Supply mix                           | Emissions             |
|   stacked across  |  list: fuel,     |   414 mTCO2/h         |
|   the day         |  MW, share       |   line across the day |
| Source                               |   by source           |
|                                      | Source                |
+--------------------------------------+-----------------------+
| Event log                                                    |
+--------------------------------------------------------------+
```

The flag splits 8 and 4 columns, and so do supply and emissions. On a 1440 by 900 laptop the flag and the top of the curves should both show without scrolling.

Supply and emissions share one time axis and one now marker, so the link between gas and CO2 is easy to see.

## Phone

```
+----------------------+
| Live v    3:00 pm PT |
+----------------------+
| (ok) Normal          |
| 38,352 MW            |
| below forecast cap.  |
| Reason sentence.     |
| Alerts: none         |
| Source               |
+----------------------+
| Today's curves       |
+----------------------+
| Supply mix           |
|  chart, top 5 fuels, |
|  "Show all 13"       |
+----------------------+
| Emissions            |
+----------------------+
| Event log            |
+----------------------+
| Replay controls      |  replay only, fixed to the bottom
+----------------------+
```

"Beside" becomes "directly after" on a phone. Charts are drawn to fit the width and never scroll sideways.

## What gets attention first

| State | First | Second | Why |
| --- | --- | --- | --- |
| Normal | The margin | The forecast peak | Nothing is wrong, so the page shows how much room there is and when it will shrink |
| Tight | The yellow flag and its word | The reason | People need the cause and the end time |
| Emergency, EEA 1 | The red flag | The alert and its end time | Serious, but the rest of the page stays calm |
| Emergency, EEA 2 and 3 | The red screen | The margin, then the curves | The flag and curves share one red field and read as one story |
| Delayed | "Delayed" and the age of the data | The last known margin, in light weight | Old numbers must not pass for current ones |
| No capacity data | The alert | Demand, in place of the margin | Status comes from alerts only, and the page says so |
| Loading | Section titles in place | Nothing else | No level appears before we know it |

Supply, emissions and the log stay on light panels in every state.

## Sections

**Status flag**
- Alerts are listed most severe first, with CAISO's name and the time window. Sep 6, 2022 at 5:30 pm has seven. Show three on desktop and one on a phone, then "4 more" or "6 more".
- With no alerts, that space says "None in effect". An upcoming alert shows there with its start time.

**Today's curves**
- **Evening ramp:** the steepest 3-hour rise in net demand that starts at 3 pm or later. On Jul 23, 2025, seen from 3:00 pm, that is a forecast rise of 19,640 MW from 4:05 to 7:05 pm. The label says "forecast" until the window has passed. The first draft ran from the day's low to its high, but on hot days that starts at 9 am, which is not an evening ramp.
- **Key:** under the chart, with a sample of each line, dash and band next to its name.
- **Line names** sit at the left, over the night hours, where the lines don't cross.
- **Why net demand matters:** on Sep 6, 2022 demand peaked at 4:55 pm, but net demand peaked at 6:55 pm, after solar faded. Both peaks go in the event log once they have passed.
- **Alert windows:** thin bars under the chart, on the same time axis, titled "When each alert was in effect". Each bar carries its alert's name, a few plain words on what it means, and its times from tablet up. Names at the far left read as unrelated to the bars.
- **No capacity data:** no capacity line or reserve band, and a note in their place. 2020 days have no net demand forecast either, so the ramp appears only as it happens.

**Supply mix and emissions**
- The table follows the stack order at every size. The six small sources share one row that opens.
- Charging and exporting are words, not only minus signs.
- If one report fails, only its section says "No data", and the strip above the flag names it. The wireframe uses the CO2 report.

**Event log**
- Newest first. Each row has a time, what happened, and a number if there is one.
- Alerts starting and ending, the demand peak, the net demand peak, the solar peak, demand passing capacity, demand response turning on, and level changes. The day's lowest net demand too.
- A high or low is listed only if it was set after 8 am and the latest reading isn't still setting it. Otherwise every night would log a "record".
- It never shows something that hasn't happened yet at the current clock, live or in replay.

**Help for people new to the grid**
- Robin's first look at the wireframes showed the page assumed too much. Most visitors won't know what net demand or EEA means.
- Every section has one plain line under its title that says how to read it. It is always visible, never in a tooltip.
- The flag explains the big number, then links to "How to read this page".
- The guide is the last section and always open, so it can be searched and linked to. Alert meanings are simplified from CAISO's Emergency Notifications fact sheet, August 2023.

## Live and replay

| | Live | Replay |
| --- | --- | --- |
| Mode bar | "Live", today's date, clock | "Replay", the past date, the replay clock |
| Controls | None | Day picker, play or pause, scrubber, speed. The Live tab is the way back |
| Freshness | "Updated 2 minutes ago" | Not shown |
| Delayed state | Possible | Never. Missing data says "No data" |
| Now marker | Moves every 5 minutes | Moves with the replay clock |

- **"Replay" and the date never leave the screen,** so a red page from 2022 can't pass for today.
- **The mode bar stays light in every state.** It is the one part an emergency doesn't turn red.
- **Day picker:** starts with the heat wave, Aug 31 to Sep 9, 2022. Then August 2020, then July 20, 2023, then normal days. The default is Sep 6, 2022.
- **Speed:** slow (an hour in 1 minute), medium (12 seconds) and fast (4 seconds). Starts at medium, where a full day takes about 5 minutes. The brief said 1x to 60x, but readings come every 5 minutes, so when Robin tried 1x and 60x both looked frozen.
- **Nothing jumps:** in replay, space is kept for the day's longest sentence and its alerts, so sections stay put as the level changes. Only the event log grows. Opening a stress day starts an hour before its first Flex Alert or emergency, not at midnight.
- **Scrubber:** the whole day, with tight in yellow and emergency in taller red, so people can jump to the moment that matters. This is the one place that shows what is coming.
- **Working in the wireframe:** day, play, speed and scrubber all run on stored days. The finished controls are in `docs/design/replay-controls.md`.
- **Desktop:** controls sit in the mode bar. **Phone:** they are fixed to the bottom, within reach of a thumb.

## Source labels

One line at the bottom of each section, never in a tooltip.

| Section | Label |
| --- | --- |
| Status flag | Source: CAISO Today's Outlook, 3:00 pm PT |
| Alerts | Source: CAISO alerts (live), or CAISO Grid Emergencies History Report (replay) |
| Curves | Source: CAISO Today's Outlook, 3:00 pm PT. If the day-ahead forecast is shown, add "same as OASIS" |
| Supply mix | Source: CAISO Today's Outlook, 3:00 pm PT |
| Emissions | Source: CAISO Today's Outlook, 3:00 pm PT |
| Event log | One line for the section: where alerts come from, and that the rest is worked out from Today's Outlook |

## What the drawings cover

The guide, and six sections in six states: loading, normal, tight, emergency, delayed, and emergency with no capacity data. Then the full page in each state at desktop and phone width, with live next to replay.
