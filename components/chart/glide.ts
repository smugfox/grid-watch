import { animate } from "motion/mini";
import { useLayoutEffect, useRef } from "react";
import { useMotionPrefs } from "../motion";

/** Put on anything in a plot that moves with the clock. `back` holds its contents still while its parent moves. */
export type Glide = "along" | "point" | "back";

/** A quarter of an hour, in percent of a day. A bigger step is a jump, and jumps don't move. */
const LONGEST = (15 / (24 * 60)) * 100;

type Spot = { x: number; y: number | null; frame: string };

/**
 * Moves the now marker, its point and the end of the lines from the last reading to this one. Everything
 * is drawn once, in its final place, and slides there with transforms, so the browser repaints nothing.
 */
export function useGlide(x: number, y: number | null, frame: string) {
  const { moves, chart } = useMotionPrefs();
  const plot = useRef<HTMLDivElement>(null);
  const last = useRef<Spot>({ x, y, frame });
  /** How far from its place the marker still is, in pixels, if a new reading comes early. */
  const left = useRef({ x: 0, y: 0 });

  useLayoutEffect(() => {
    const before = last.current;
    const togo = left.current;
    left.current = { x: 0, y: 0 };
    last.current = { x, y, frame };
    const step = x - before.x;
    const el = plot.current;
    // A new axis moves every line at once, so the marker goes with them.
    if (!el || !moves || before.frame !== frame || step <= 0 || step > LONGEST) return;

    const dx = togo.x - (step / 100) * el.clientWidth;
    const dy = y === null || before.y === null ? 0 : togo.y + ((before.y - y) / 100) * el.clientHeight;
    const from = { along: [dx, 0], point: [dx, dy], back: [-dx, 0] };
    const parts = [...el.querySelectorAll<HTMLElement>("[data-glide]")];
    const runs = parts.map((part) => {
      const [fx, fy] = from[part.dataset.glide as Glide];
      return animate(part, { transform: [`translate(${fx}px, ${fy}px)`, "translate(0px, 0px)"] }, chart);
    });
    const start = performance.now();
    const settle = () => parts.forEach((part) => (part.style.transform = ""));
    let live = true;
    Promise.all(runs).then(() => live && settle());
    return () => {
      live = false;
      const rest = Math.max(0, 1 - (performance.now() - start) / (chart.duration * 1000));
      left.current = { x: dx * rest, y: dy * rest };
      runs.forEach((run) => run.cancel());
      settle();
    };
  }, [x, y, frame, moves, chart]);

  return plot;
}
