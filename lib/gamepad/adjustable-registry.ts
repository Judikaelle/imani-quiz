// A tiny id → callback registry for controls a gamepad adjusts in place
// (steppers, volume sliders) rather than navigates away from. Deliberately
// not synthetic KeyboardEvents: native <input type="range"> often ignores
// untrusted keyboard events for security reasons, so left/right on a
// focused adjustable control calls straight into the control's own change
// handler instead of trying to fake a key press it might not honor.
//
// A focusable element opts in by setting data-adjust-id={id} and
// registering here; use-gamepad-navigation.ts looks up
// document.activeElement's data-adjust-id and, if found, calls the
// registered callback instead of moving focus.

type AdjustFn = (delta: 1 | -1) => void;

const registry = new Map<string, AdjustFn>();

/** Called from a control's own effect on mount; the returned cleanup deregisters it on unmount. */
export function registerAdjustable(id: string, adjust: AdjustFn): () => void {
  registry.set(id, adjust);
  return () => {
    // Only delete if we're still the registered callback — a fast
    // remount (id reused) could otherwise have a stale unmount effect
    // clobber the new registration.
    if (registry.get(id) === adjust) registry.delete(id);
  };
}

export function getAdjustable(id: string): AdjustFn | undefined {
  return registry.get(id);
}
