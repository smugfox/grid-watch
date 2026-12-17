import { useMemo, useSyncExternalStore } from "react";

/** The motion tokens in app/globals.css, in the shape the Motion library takes. Change both together. */
const EASE_OUT: [number, number, number, number] = [0.2, 0, 0, 1];
const EASE_IN_OUT: [number, number, number, number] = [0.4, 0, 0.2, 1];
const TIMINGS = {
  tick: { duration: 0.24, ease: EASE_OUT },
  chart: { duration: 0.4, ease: EASE_OUT },
  raise: { duration: 0.6, ease: EASE_OUT },
  lower: { duration: 0.4, ease: EASE_IN_OUT },
};

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** The one switch for movement. With `reduced` on, everything changes at once. */
export function useMotionPrefs() {
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
  return useMemo(() => ({ reduced, ...TIMINGS }), [reduced]);
}
