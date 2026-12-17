"use client";

import { cubicBezier } from "motion";
import { useLayoutEffect, useRef } from "react";
import { num } from "./format";
import { useMotionPrefs } from "./motion";

/**
 * A number that counts to its new value when time moves on. The sign is left to the words beside it.
 * It writes straight to the page, so a count costs no React work.
 */
export function Ticking({ value }: { value: number }) {
  const { moves, tick } = useMotionPrefs();
  const text = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);

  useLayoutEffect(() => {
    const el = text.current;
    if (!el) return;
    const write = (v: number) => {
      shown.current = v;
      el.textContent = num(Math.abs(v));
    };
    // "To spare" and "over" are different things to count, so a change of side starts from zero.
    const from = Math.sign(shown.current) === Math.sign(value) ? shown.current : 0;
    if (!moves || shown.current === value) {
      write(value);
      return;
    }
    const ease = cubicBezier(...tick.ease);
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const done = Math.min(1, Math.max(0, (now - start) / (tick.duration * 1000)));
      write(done === 1 ? value : Math.round(from + (value - from) * ease(done)));
      if (done < 1) frame = requestAnimationFrame(step);
    };
    step(start);
    return () => cancelAnimationFrame(frame);
  }, [value, moves, tick]);

  return <span ref={text}>{num(Math.abs(value))}</span>;
}
