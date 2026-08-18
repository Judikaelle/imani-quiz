"use client";

import { useGamepadNavigation } from "@/lib/gamepad/use-gamepad-navigation";

/** Mounted once in the root layout — see use-gamepad-navigation.ts for what it actually does. Renders nothing. */
export function GamepadNavigator() {
  useGamepadNavigation();
  return null;
}
