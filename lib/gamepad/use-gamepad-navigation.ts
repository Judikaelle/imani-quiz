"use client";

import { useEffect, useRef } from "react";
import { getAdjustable } from "./adjustable-registry";

const DEADZONE = 0.5;
const REPEAT_DELAY_MS = 350; // pause before a held direction starts repeating
const REPEAT_RATE_MS = 120; // repeat interval once it does

type Direction = "up" | "down" | "left" | "right";

// Real semantic elements only — every interactive control in the app is
// already one of these (see the gamepad-nav inventory), so this needs no
// per-screen configuration.
const FOCUSABLE_SELECTOR = 'button:not(:disabled), a[href], input:not([type="hidden"]):not(:disabled), [tabindex="0"]';

function isVisible(el: HTMLElement): boolean {
  return el.offsetParent !== null;
}

function getFocusableElements(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(isVisible);
}

/**
 * TV/console-style spatial navigation: from the focused element's rect,
 * picks the closest candidate in the pressed direction. Candidates are
 * filtered to the correct half-plane first (nothing behind you counts),
 * then scored by primary-axis distance plus a penalty for perpendicular
 * offset, so a slightly-offset element below doesn't lose to a much
 * further one directly below. No wrap-around at screen edges — simpler and
 * more predictable than looping back to the opposite side.
 */
function findNextFocusTarget(current: HTMLElement | null, direction: Direction): HTMLElement | null {
  const candidates = getFocusableElements();
  if (candidates.length === 0) return null;
  if (!current) return candidates[0];

  const from = current.getBoundingClientRect();
  const fromCenterX = from.left + from.width / 2;
  const fromCenterY = from.top + from.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    if (el === current) continue;
    const rect = el.getBoundingClientRect();
    const dx = rect.left + rect.width / 2 - fromCenterX;
    const dy = rect.top + rect.height / 2 - fromCenterY;

    let primary: number;
    let perpendicular: number;
    if (direction === "up") {
      if (dy >= -1) continue;
      primary = -dy;
      perpendicular = Math.abs(dx);
    } else if (direction === "down") {
      if (dy <= 1) continue;
      primary = dy;
      perpendicular = Math.abs(dx);
    } else if (direction === "left") {
      if (dx >= -1) continue;
      primary = -dx;
      perpendicular = Math.abs(dy);
    } else {
      if (dx <= 1) continue;
      primary = dx;
      perpendicular = Math.abs(dy);
    }

    // Perpendicular offset weighted more heavily than raw distance would
    // suggest — otherwise a far-away element directly ahead loses to a
    // close one that's mostly off to the side, which reads as the wrong
    // element "stealing" the move.
    const score = primary + perpendicular * 2;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

function readDirection(gp: Gamepad): Direction | null {
  // Standard mapping: D-pad is buttons 12(up)/13(down)/14(left)/15(right).
  if (gp.buttons[12]?.pressed) return "up";
  if (gp.buttons[13]?.pressed) return "down";
  if (gp.buttons[14]?.pressed) return "left";
  if (gp.buttons[15]?.pressed) return "right";
  // Left stick as a fallback, same deadzone-gated reading every console UI uses.
  const [x, y] = gp.axes;
  if (y !== undefined && y < -DEADZONE) return "up";
  if (y !== undefined && y > DEADZONE) return "down";
  if (x !== undefined && x < -DEADZONE) return "left";
  if (x !== undefined && x > DEADZONE) return "right";
  return null;
}

/**
 * Mounted once, globally (see components/gamepad/gamepad-navigator.tsx) —
 * polls the Gamepad API on a rAF loop only while a pad is actually
 * connected, translates D-pad/stick into spatial focus movement, A into a
 * click on whatever's focused, and B into "back". No per-screen wiring:
 * every screen in the app is built from real buttons/links/inputs already,
 * so this works uniformly everywhere without touching the screens themselves.
 */
export function useGamepadNavigation() {
  const activeRef = useRef(false);
  const lastDirectionRef = useRef<Direction | null>(null);
  const nextRepeatAtRef = useRef(0);
  const prevAPressedRef = useRef(false);
  const prevBPressedRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    function moveFocus(direction: Direction) {
      const active = document.activeElement;
      // document.activeElement defaults to <body> when nothing is
      // meaningfully focused — treat that the same as "nothing focused"
      // rather than as a real navigation origin.
      const current = active && active !== document.body ? (active as HTMLElement) : null;

      const adjustId = current?.dataset.adjustId;
      if (adjustId && (direction === "left" || direction === "right")) {
        const adjust = getAdjustable(adjustId);
        if (adjust) {
          adjust(direction === "left" ? -1 : 1);
          return;
        }
      }

      findNextFocusTarget(current, direction)?.focus();
    }

    function tick(gp: Gamepad) {
      const now = performance.now();
      const direction = readDirection(gp);

      if (direction) {
        const isNewDirection = direction !== lastDirectionRef.current;
        if (isNewDirection || now >= nextRepeatAtRef.current) {
          moveFocus(direction);
          nextRepeatAtRef.current = now + (isNewDirection ? REPEAT_DELAY_MS : REPEAT_RATE_MS);
        }
        lastDirectionRef.current = direction;
      } else {
        lastDirectionRef.current = null;
        nextRepeatAtRef.current = 0;
      }

      // Edge-triggered: a press fires once, not every frame it's held.
      const aPressed = !!gp.buttons[0]?.pressed;
      if (aPressed && !prevAPressedRef.current) {
        (document.activeElement as HTMLElement | null)?.click();
      }
      prevAPressedRef.current = aPressed;

      const bPressed = !!gp.buttons[1]?.pressed;
      if (bPressed && !prevBPressedRef.current) {
        history.back();
      }
      prevBPressedRef.current = bPressed;
    }

    function loop() {
      if (!activeRef.current) return;
      const gp = navigator.getGamepads().find((g): g is Gamepad => g !== null);
      if (gp) tick(gp);
      rafRef.current = requestAnimationFrame(loop);
    }

    function start() {
      if (activeRef.current) return;
      activeRef.current = true;
      loop();
    }

    function stop() {
      // Only actually stop once every pad is gone — a second controller
      // disconnecting shouldn't kill navigation for the one still plugged in.
      if (navigator.getGamepads().some((g) => g !== null)) return;
      activeRef.current = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    }

    window.addEventListener("gamepadconnected", start);
    window.addEventListener("gamepaddisconnected", stop);

    // A pad already connected before this mounted (hot reload, or plugged
    // in before the page loaded) never fires "gamepadconnected" — check directly.
    if (navigator.getGamepads().some((g) => g !== null)) start();

    return () => {
      window.removeEventListener("gamepadconnected", start);
      window.removeEventListener("gamepaddisconnected", stop);
      activeRef.current = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);
}
