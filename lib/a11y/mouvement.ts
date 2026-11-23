"use client";

import { useSyncExternalStore } from "react";
import { ATTRIBUTS } from "@/lib/apparence";
import { sAbonnerAuxReglages } from "@/lib/settings";

/**
 * Le mouvement réduit : celui du système, ou celui des Options.
 *
 * Le jeu se calmait déjà sous `prefers-reduced-motion` — la feuille de style
 * coupe ses animations dans une vingtaine de blocs, et une dizaine d'écrans
 * le demandaient à `matchMedia`. Seulement si le système le demandait, et
 * l'application de Steam n'y donne pas accès (audit d'accessibilité du
 * 20 novembre 2026). « Réduire les animations », dans les Options, fait valoir
 * les mêmes règles, sans les réécrire :
 *
 * - côté écran, tout passe par `mouvementReduit` ou `useMouvementReduit`, qui
 *   lisent l'un ou l'autre — lib/a11y/mouvement.test.ts y veille ;
 * - côté feuille, `forcerLeMouvementReduit` ajoute « all » aux règles
 *   `@media (prefers-reduced-motion: reduce)` : elles s'appliquent alors à
 *   tout le monde, et l'en retirer rend la main au système.
 */
export const MEDIA_MOUVEMENT_REDUIT = "(prefers-reduced-motion: reduce)";

/** Le réglage des Options, tel que <html> le porte (posé avant la première image, voir scriptDApparence). */
const reduitDansLeJeu = () => document.documentElement.getAttribute(ATTRIBUTS.mouvement) === "reduit";

/** Faut-il réduire le mouvement, là, maintenant ? Faux au rendu serveur. */
export function mouvementReduit(): boolean {
  if (typeof window === "undefined") return false;
  return reduitDansLeJeu() || !!window.matchMedia?.(MEDIA_MOUVEMENT_REDUIT).matches;
}

function sAbonner(prevenir: () => void): () => void {
  const media = window.matchMedia?.(MEDIA_MOUVEMENT_REDUIT);
  media?.addEventListener("change", prevenir);
  const desabonner = sAbonnerAuxReglages(prevenir);
  return () => {
    media?.removeEventListener("change", prevenir);
    desabonner();
  };
}

/** La même chose, suivie : l'écran se remet à jour quand le réglage change. */
export function useMouvementReduit(): boolean {
  return useSyncExternalStore(sAbonner, mouvementReduit, () => false);
}

interface RegleLue {
  media?: ArrayLike<string> & { appendMedium(m: string): void; deleteMedium(m: string): void };
}
interface FeuilleLue {
  readonly cssRules: ArrayLike<RegleLue>;
}

/**
 * Fait valoir, ou non, les règles de mouvement réduit des feuilles données —
 * `document.styleSheets` en vrai. Une feuille qu'on ne peut pas lire (une
 * autre origine) est passée.
 */
export function forcerLeMouvementReduit(feuilles: ArrayLike<object>, actif: boolean): void {
  for (const feuille of Array.from(feuilles) as FeuilleLue[]) {
    let regles: ArrayLike<RegleLue>;
    try {
      regles = feuille.cssRules;
    } catch {
      continue;
    }
    for (const regle of Array.from(regles)) {
      const media = regle.media;
      if (!media || !Array.from(media).some((m) => m.replace(/\s+/g, " ").includes("prefers-reduced-motion: reduce"))) continue;
      const forcee = Array.from(media).includes("all");
      if (actif && !forcee) media.appendMedium("all");
      else if (!actif && forcee) media.deleteMedium("all");
    }
  }
}
