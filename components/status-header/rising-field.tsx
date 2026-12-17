"use client";

import { animate } from "motion/mini";
import { useLayoutEffect, useRef, useState } from "react";
import { useMotionPrefs } from "../motion";
import { LEVEL_WORDS } from "../status-chip";
import { fillsScreen, type View } from "../view";

/** How high the color stands. Late data is not a worse grid, so it neither rises nor falls. */
function rank(view: View): number {
  if (fillsScreen(view.status)) return 3;
  return { normal: 0, delayed: 0, tight: 1, emergency: 2 }[view.status.level];
}

/** Replay moves in small steps forward. A bigger gap is a jump to another time, and jumps don't move. */
const LONGEST_STEP = 15 * 60_000;
function follows(before: View, after: View): boolean {
  if (before.mode !== after.mode) return false;
  const gap = Date.parse(after.now) - Date.parse(before.now);
  return gap >= 0 && (after.mode === "live" || gap <= LONGEST_STEP);
}

type Change = { old: View; rises: boolean; wholeBlock: boolean };

/**
 * The flag and the chart under it. When the grid gets worse, the new color rises over the old page
 * from the bottom. When it eases, the old color sinks away. Both pages are drawn in full, and only
 * the edge between them moves, so the text is readable on its own color at every moment.
 */
export function RisingField({
  view,
  moves,
  children,
}: {
  view: View | null;
  /** True while time runs by itself: live, or replay that is playing. */
  moves: boolean;
  /** Draws the block for a view. The flag comes first. */
  children: (view: View | null) => React.ReactNode;
}) {
  const prefs = useMotionPrefs();
  const [last, setLast] = useState(view);
  const [change, setChange] = useState<Change | null>(null);
  const [news, setNews] = useState<View | null>(null);
  const current = useRef<HTMLDivElement>(null);
  const previous = useRef<HTMLDivElement>(null);

  if (view !== last) {
    setLast(view);
    const ran = moves && view !== null && last !== null && follows(last, view);
    if (ran && view.status.level !== last.status.level) setNews(view);
    if (!ran) setChange(null);
    else if (rank(view) !== rank(last)) {
      setChange(
        prefs.reduced
          ? null
          : { old: last, rises: rank(view) > rank(last), wholeBlock: Math.max(rank(view), rank(last)) === 3 },
      );
    }
  }

  useLayoutEffect(() => {
    const layer = change?.rises ? current.current : previous.current;
    if (!change || !layer) return;
    // The edge crosses only what is on screen, so all of its time is seen.
    const box = layer.getBoundingClientRect();
    const flag = layer.firstElementChild?.getBoundingClientRect().height ?? box.height;
    const bottom = Math.min(change.wholeBlock ? box.height : flag, window.innerHeight - box.top);
    const top = Math.max(0, -box.top);
    const path = [Math.max(top, bottom), top].map((y) => `inset(${y}px 0px 0px 0px)`);
    const run = animate(
      layer,
      { clipPath: change.rises ? path : path.reverse() },
      change.rises ? prefs.raise : prefs.lower,
    );
    let live = true;
    run.then(() => live && setChange(null));
    return () => {
      live = false;
      run.cancel();
      layer.style.clipPath = "";
    };
  }, [change, prefs]);

  const message = news && `${LEVEL_WORDS[news.status.level]}. ${news.status.reason}`;
  const urgent = news?.status.level === "emergency";
  return (
    <div className="relative">
      <p role="status" className="sr-only">
        {!urgent && message}
      </p>
      <p role="alert" className="sr-only">
        {urgent && message}
      </p>
      <div ref={current} className={`relative ${fieldOf(view)} ${change?.rises ? "z-1" : ""}`}>
        {children(view)}
      </div>
      {change && (
        <div ref={previous} inert aria-hidden="true" className={`absolute inset-0 overflow-hidden ${fieldOf(change.old)}`}>
          {children(change.old)}
        </div>
      )}
    </div>
  );
}

const fieldOf = (view: View | null) =>
  view && fillsScreen(view.status) ? "bg-emergency text-on-emergency" : "bg-page";
