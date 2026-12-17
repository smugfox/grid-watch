# Replay controls

Status: first finished version, Dec 17, 2026. Waiting for Robin's review. Motion rules are in `foundations.md`, section 8.

Components: `components/replay-controls/`. Built on React Aria Components.

## The idea

It works like a video player: pick a day, press play, drag the timeline, change the speed. The order is the same at every size, and it is also the tab order.

| Width | Layout |
| --- | --- |
| Desktop | One row in the mode bar: day, play, timeline, speed |
| Tablet | Fixed to the bottom, two rows: day, then play, timeline, speed |
| Phone | Fixed to the bottom, three rows: day, then play and timeline, then speed. Play is an icon |

"Back to live" is gone. The Live tab sits right above and does the same thing.

## Parts

- **Day:** a grouped menu, the heat wave first. Each row has the date, then what happened. Normal days show only the date. It opens upward on a phone.
- **Play:** the button keeps its width when the word changes. Playing at the end of the day starts it over.
- **Timeline:** the whole day, with tight in thin yellow and emergency in taller red. The clock waits while the circle is held.
- **Speed:** Slow, Medium and Fast, all in view. The guide says what they mean, and screen readers hear it with the name.

## Keyboard

| Control | Keys |
| --- | --- |
| Day | Enter, Space or arrows open it. Arrows move, typing finds a date, Escape closes |
| Play | Space or Enter |
| Timeline | Arrows: 5 minutes. Page Up and Page Down: 1 hour. Home and End: start and end of the day |
| Speed | Arrows |

The timeline reads out the time and the level, such as "5:30 pm PT, emergency".

## States

- **Loading a day:** the timeline says "Loading", and play and the timeline are off. The page keeps the day before until the new one is ready.
- **Failed:** goes back to the day before and says "That day didn't load. Try again."

## For the build session

`ReplayControls` holds no clock. It needs `start`, `now`, `stretches` (the level across the whole day), `loading`, and `onSeek(now, done)`. `done` is false while the circle is held, so pause the clock until it is true. `app/wireframes/replay-console.tsx` is a working example.

### Keeping it fast

Measured on a production build, Dec 17, 2026. "Phone" is a 390px screen with the processor slowed 4x.

| | Before | After |
| --- | --- | --- |
| Fast drag on a phone: frames over 25 ms | 105 of 249 | 1 of 143 |
| Fast drag on a phone: script per step | 24 ms | 11 ms |
| Fast drag on desktop: script per step | 5.9 ms | 3.8 ms |
| Playing at Medium on desktop: processor busy | 7% | 3% |
| Memory after changing days 80 times | Not measured | 9 MB, level |

What to keep when wiring the real page:

- **Redraw per reading, not per tick.** The clock ticks 4 times a second, but readings come every 5 minutes. Build the view from the clock rounded down to 5 minutes, and wrap the sections in `memo`.
- **The slider goes first.** The view follows the clock through `useDeferredValue`, so a slow phone skips steps instead of making the circle wait.
- **Reuse the stored readings.** The charts remember work per interval object. Pass past intervals through as they are. Copying them on every step throws that away.
- **Say how time runs.** Wrap the sections in `TimeContext` (`components/motion.ts`): `runs` is true when live or playing and the slider is free, and `pace` is the seconds between readings in replay. Keep the same object until one of them changes. Nothing moves without it.
- **Motion adds a little.** Playing now keeps the processor 6% busy at Medium and 13% at Fast, with no late frames on the slowed phone. Dragging costs the same as before, because nothing glides or counts during a drag.
- **Render the controls once.** The same element is fixed to the bottom on a phone and sits in the bar on desktop.
- **Download:** the replay page is about 240 KB of compressed script. The largest file, 95 KB, loads only on this page and includes React Aria. Live mode doesn't need the controls, so load them only in replay.
