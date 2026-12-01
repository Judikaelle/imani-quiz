"use client";

import { useCallback, useEffect, useReducer, useState } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { type Bandeau, bandeauSuivant } from "@/lib/gamepad/bandeau";
import { useGamepadNavigation } from "@/lib/gamepad/use-gamepad-navigation";

/** How long the "connected" toast stays up before it retires itself. */
const TOAST_MS = 2500;

/** Les glyphes des deux boutons de la manette, tels qu'ils sont gravés dessus : pas du texte à traduire. */
const BOUTON_VALIDER = "A";
const BOUTON_RETOUR = "B";

/**
 * Le bandeau « Manette détectée », et sa région vivante.
 *
 * LA RÉGION RESTE MONTÉE, VIDE, entre deux bandeaux. Elle naissait avec son
 * texte, et un conteneur qui apparaît en même temps que ce qu'il dit n'est pas
 * lu par une bonne partie des couples navigateur et lecteur d'écran (audit
 * d'accessibilité du 20 novembre 2026). Seul le bandeau, dedans, va et vient.
 */
export function AnnonceDeManette({ toast }: { toast: Bandeau }) {
  const t = useT().options.manette;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed top-20 right-4 z-50">
      {toast !== "aucun" && (
        <p
          // Sous la barre système, qui occupe le coin depuis qu'elle y porte le
          // volume et le plein écran : au ras du bord, le bandeau passait
          // par-dessus.
          className="ui-arrivee candy-panel flex items-center gap-2 px-4 py-2.5 text-sm font-bold"
          style={
            toast === "detectee"
              ? { borderColor: "var(--candy-win)", color: "var(--candy-win-texte)" }
              : { color: "var(--muted-foreground)" }
          }
        >
          <span aria-hidden="true" className="text-lg">
            🎮
          </span>
          {toast === "detectee" ? t.detectee : t.deconnectee}
        </p>
      )}
    </div>
  );
}

/**
 * Mounted once in the root layout. Renders nothing by itself beyond the
 * gamepad-mode UI: a corner toast on the connect/disconnect edge (mirroring
 * the "controller connected" notification every console shows, since
 * nothing else here tells a player their input even registered), and a
 * persistent A/B legend for as long as gamepad mode stays active — the
 * two buttons never mean anything else app-wide (A confirms, B goes back),
 * so a static pair of badges is enough; no per-screen legend to keep in sync.
 *
 * Le bandeau de déconnexion, lui, n'est plus passager : il reste tant que la
 * manette manque, ou jusqu'au premier geste au clavier ou à la souris (voir
 * lib/gamepad/bandeau.ts).
 */
export function GamepadNavigator() {
  const t = useT().options.manette;
  const [active, setActive] = useState(false);
  // « Manette déconnectée » reste tant qu'elle manque : voir lib/gamepad/bandeau.ts.
  const [toast, signaler] = useReducer(bandeauSuivant, "aucun");

  useEffect(() => {
    if (toast !== "detectee") return;
    const t = setTimeout(() => signaler("delai"), TOAST_MS);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (toast !== "deconnectee") return;
    const autreGeste = () => signaler("autre-geste");
    window.addEventListener("keydown", autreGeste);
    window.addEventListener("pointerdown", autreGeste);
    return () => {
      window.removeEventListener("keydown", autreGeste);
      window.removeEventListener("pointerdown", autreGeste);
    };
  }, [toast]);

  const handleStatusChange = useCallback((nowActive: boolean) => {
    setActive(nowActive);
    // L'anneau de focus dépend de cet attribut : voir globals.css. Posé sur
    // la racine plutôt que passé en contexte, parce qu'il commande une règle
    // de style et rien d'autre.
    if (nowActive) document.documentElement.dataset.gamepad = "on";
    else delete document.documentElement.dataset.gamepad;
    signaler(nowActive ? "branchee" : "debranchee");
  }, []);

  useGamepadNavigation(handleStatusChange);

  return (
    <>
      <AnnonceDeManette toast={toast} />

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
              className="flex size-5 items-center justify-center rounded-full border-2 border-black/20 text-[calc(0.65rem*var(--echelle-texte,1))] font-black text-[var(--candy-ink)]"
              style={{ background: "var(--candy-win)" }}
              aria-hidden="true"
            >
              {BOUTON_VALIDER}
            </span>
            {t.valider}
          </span>
          <span
            className="flex items-center gap-1.5 rounded-full border-[3px] px-3 py-1.5 text-xs font-bold text-foreground"
            style={{ background: "color-mix(in srgb, var(--card) 80%, transparent)", borderColor: "var(--border)" }}
          >
            <span
              className="flex size-5 items-center justify-center rounded-full border-2 border-black/20 text-[calc(0.65rem*var(--echelle-texte,1))] font-black text-[var(--candy-ink)]"
              style={{ background: "var(--candy-lose)" }}
              aria-hidden="true"
            >
              {BOUTON_RETOUR}
            </span>
            {t.retour}
          </span>
        </div>
      )}
    </>
  );
}
