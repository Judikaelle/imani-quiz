"use client";

import { useCallback, useEffect, useId } from "react";
import { registerAdjustable } from "@/lib/gamepad/adjustable-registry";

/**
 * Replaces a native <select> — a gamepad can't drive an OS-native dropdown,
 * but this is a single focusable "◀ value ▶" unit a gamepad's left/right
 * can step through directly (see lib/gamepad/use-gamepad-navigation.ts,
 * which looks up the data-adjust-id this registers under). The outer div is
 * the one navigation target, not three fragmented ones, so spatial nav
 * lands on it as a whole rather than on its arrow buttons individually.
 */
export function Stepper<T extends string | number>({
  value,
  options,
  label,
  onChange,
}: {
  value: T;
  options: T[];
  label?: (value: T) => string;
  onChange: (value: T) => void;
}) {
  const id = useId();
  const index = options.indexOf(value);

  const move = useCallback(
    (delta: 1 | -1) => {
      const next = options[(index + delta + options.length) % options.length];
      onChange(next);
    },
    [index, options, onChange],
  );

  useEffect(() => registerAdjustable(id, move), [id, move]);

  return (
    <div
      tabIndex={0}
      data-adjust-id={id}
      role="spinbutton"
      // Le clavier, qui manquait. Le réglage était focalisable et muet : ses
      // deux flèches sont hors de l'ordre de tabulation — c'est voulu, la
      // manette ne doit atterrir que sur l'enveloppe — si bien qu'au clavier
      // on ne pouvait ni changer le nombre de questions, ni le chrono, ni le
      // mode de thèmes. Un `role="spinbutton"` promet ces touches, en plus.
      onKeyDown={(e) => {
        const pas = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
        if (pas !== 0) {
          e.preventDefault();
          move(pas);
          return;
        }
        // Home et End vont aux extrémités, comme sur tout réglage de ce rôle.
        if (e.key === "Home" || e.key === "End") {
          e.preventDefault();
          onChange(options[e.key === "Home" ? 0 : options.length - 1]);
        }
      }}
      aria-valuenow={index}
      aria-valuetext={label ? label(value) : String(value)}
      className="flex items-center gap-1 rounded-xl border-[3px] border-foreground/15 bg-card px-1 py-1 text-sm font-semibold"
    >
      {/* tabIndex={-1}: still real, clickable buttons for mouse/touch, but
          excluded from the gamepad's spatial navigation (see
          FOCUSABLE_SELECTOR in use-gamepad-navigation.ts) — the wrapping
          div above is the one target a controller should ever land on. */}
      <button
        type="button"
        tabIndex={-1}
        onClick={() => move(-1)}
        aria-label="Valeur précédente"
        className="candy-btn shrink-0 px-2.5 py-1.5 text-white"
        style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
      >
        ◀
      </button>
      <span className="flex-1 text-center tabular-nums">{label ? label(value) : value}</span>
      <button
        type="button"
        tabIndex={-1}
        onClick={() => move(1)}
        aria-label="Valeur suivante"
        className="candy-btn shrink-0 px-2.5 py-1.5 text-white"
        style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
      >
        ▶
      </button>
    </div>
  );
}
