import { createContext, use, useMemo, useSyncExternalStore } from "react";

/** The motion tokens in app/globals.css, in the shape the Motion library takes. Change both together. */
const EASE_OUT: [number, number, number, number] = [0.2, 0, 0, 1];
const EASE_IN_OUT: [number, number, number, number] = [0.4, 0, 0.2, 1];
const TIMINGS = {
  tick: { duration: 0.24, ease: EASE_OUT },
  raise: { duration: 0.6, ease: EASE_OUT },
  lower: { duration: 0.4, ease: EASE_IN_OUT },
};
const CHART = { duration: 0.4, ease: EASE_OUT };

/**
 * How time runs on this page. `runs` is true when it moves by itself: live, or replay that is playing.
 * `pace` is the seconds between two readings in replay, so charts can move at a steady speed.
 */
export type Time = { runs: boolean; pace?: number };
export const TimeContext = createContext<Time>({ runs: false });

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** The one switch for movement. Unless `moves` is true, everything changes at once. */
export function useMotionPrefs() {
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
  const { runs, pace } = use(TimeContext);
  return useMemo(
    () => ({
      runs,
      moves: runs && !reduced,
      ...TIMINGS,
      // Never longer than a second. On Slow, a reading arrives, the charts move, then they rest.
      chart: pace ? { duration: Math.min(pace, 1), ease: "linear" as const } : CHART,
    }),
    [runs, pace, reduced],
  );
}
