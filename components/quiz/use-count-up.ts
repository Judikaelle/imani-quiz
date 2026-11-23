"use client";

import { useEffect, useRef, useState } from "react";
import { mouvementReduit } from "@/lib/a11y/mouvement";

/** Le mouvement réduit, du système ou des Options — voir lib/a11y/mouvement.ts. */
export const reducedMotion = mouvementReduit;

/**
 * Ramps from 0 to `target` on mount — a score that counts up reads as earned
 * where a printed one reads as recorded. Eased so it decelerates into the
 * final value instead of stopping dead.
 *
 * `delayMs` holds it at 0 first, so a counter can be lined up behind whatever
 * animation introduces it.
 */
/**
 * Runs from wherever it currently is up to `target` whenever that changes —
 * unlike useCountUp, which always starts from zero.
 *
 * For a score that gains points mid-screen: restarting from zero on every
 * change would erase the sense of a total being added to.
 */
export function useTween(target: number, durationMs = 900): number {
  const [value, setValue] = useState(target);
  const from = useRef(target);

  useEffect(() => {
    const origin = from.current;
    if (origin === target || reducedMotion()) {
      from.current = target;
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / durationMs);
      setValue(Math.round(origin + (target - origin) * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
      else from.current = target;
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      from.current = target;
    };
  }, [target, durationMs]);

  return reducedMotion() ? target : value;
}

export function useCountUp(target: number, durationMs = 1100, delayMs = 0): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    // Reduced motion still goes through the frame callback rather than a
    // synchronous setState in the effect body — it just lands on the final
    // value on its very first frame.
    const instant = reducedMotion();
    let frame = 0;
    const start = performance.now() + (instant ? 0 : delayMs);
    const tick = (t: number) => {
      const p = instant ? 1 : Math.min(1, Math.max(0, (t - start) / durationMs));
      setValue(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs, delayMs]);
  return value;
}
