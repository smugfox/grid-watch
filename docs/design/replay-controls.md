# Replay controls

Status: first finished version, Dec 17, 2026. Waiting for Robin's review. No motion yet.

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

`ReplayControls` holds no clock. It needs `stretches` (the level across the whole day), `loading`, and `onSeek(now, done)`. `done` is false while the circle is held, so pause the clock until it is true. `app/wireframes/replay-console.tsx` is a working example.
