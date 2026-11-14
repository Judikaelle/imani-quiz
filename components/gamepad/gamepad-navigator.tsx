"use client";

import { useCallback, useRef, useState } from "react";
import { useGamepadNavigation } from "@/lib/gamepad/use-gamepad-navigation";

type Toast = "none" | "connected" | "disconnected";
/** How long the connect/disconnect toast stays up before it retires itself. */
const TOAST_MS = 2500;

/**
 * Mounted once in the root layout. Renders nothing by itself beyond the
 * gamepad-mode UI: a corner toast on the connect/disconnect edge (mirroring
 * the "controller connected" notification every console shows, since
 * nothing else here tells a player their input even registered), and a
 * persistent A/B legend for as long as gamepad mode stays active — the
 * two buttons never mean anything else app-wide (A confirms, B goes back),
 * so a static pair of badges is enough; no per-screen legend to keep in sync.
 */
export function GamepadNavigator() {
  const [active, setActive] = useState(false);
  const [toast, setToast] = useState<Toast>("none");
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((kind: Exclude<Toast, "none">) => {
    if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
    setToast(kind);
    toastTimerRef.current = setTimeout(() => {
      setToast("none");
      toastTimerRef.current = null;
    }, TOAST_MS);
  }, []);

  const handleStatusChange = useCallback(
    (nowActive: boolean) => {
      setActive(nowActive);
      // L'anneau de focus dépend de cet attribut : voir globals.css. Posé sur
      // la racine plutôt que passé en contexte, parce qu'il commande une règle
      // de style et rien d'autre.
      if (nowActive) document.documentElement.dataset.gamepad = "on";
      else delete document.documentElement.dataset.gamepad;
      showToast(nowActive ? "connected" : "disconnected");
    },
    [showToast],
  );

  useGamepadNavigation(handleStatusChange);

  return (
    <>
      {toast !== "none" && (
        <div
          role="status"
          aria-live="polite"
          // Sous la barre système, qui occupe le coin depuis qu'elle y porte le
          // volume et le plein écran : au ras du bord, le bandeau passait
          // par-dessus.
          className="ui-arrivee candy-panel pointer-events-none fixed top-20 right-4 z-50 flex items-center gap-2 px-4 py-2.5 text-sm font-bold"
          style={
            toast === "connected"
              ? { borderColor: "var(--candy-win)", color: "var(--candy-win-texte)" }
              : { color: "var(--muted-foreground)" }
          }
        >
          <span aria-hidden="true" className="text-lg">
            🎮
          </span>
          {toast === "connected" ? "Manette détectée — mode manette actif" : "Manette déconnectée"}
        </div>
      )}

      {active && (
        // La légende écrit dans la couleur du texte, pas en blanc : sur les
        // fonds clairs, la carte est blanche, et « Valider » et « Retour »
        // disparaissaient. Les ronds A et B gardent leur blanc, sur leur
        // couleur vive.
        <div className="pointer-events-none fixed right-4 bottom-4 z-40 flex items-center gap-2">
          <span
            className="flex items-center gap-1.5 rounded-full border-[3px] px-3 py-1.5 text-xs font-bold text-foreground"
            style={{ background: "color-mix(in srgb, var(--card) 80%, transparent)", borderColor: "var(--border)" }}
          >
            <span
              className="flex size-5 items-center justify-center rounded-full border-2 border-black/20 text-[0.65rem] font-black text-[var(--candy-ink)]"
              style={{ background: "var(--candy-win)" }}
              aria-hidden="true"
            >
              A
            </span>
            Valider
          </span>
          <span
            className="flex items-center gap-1.5 rounded-full border-[3px] px-3 py-1.5 text-xs font-bold text-foreground"
            style={{ background: "color-mix(in srgb, var(--card) 80%, transparent)", borderColor: "var(--border)" }}
          >
            <span
              className="flex size-5 items-center justify-center rounded-full border-2 border-black/20 text-[0.65rem] font-black text-[var(--candy-ink)]"
              style={{ background: "var(--candy-lose)" }}
              aria-hidden="true"
            >
              B
            </span>
            Retour
          </span>
        </div>
      )}
    </>
  );
}
