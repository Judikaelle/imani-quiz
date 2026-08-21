"use client";

import { useSyncExternalStore } from "react";

/**
 * L'état plein écran, et de quoi en changer.
 *
 * `useSyncExternalStore` plutôt qu'un `useState` synchronisé dans un effet :
 * l'état vit dans le document, pas dans React, et c'est l'outil prévu pour
 * ça. Il donne au passage un instantané serveur explicite, donc aucun écart
 * d'hydratation, et évite d'appeler setState depuis un effet — ce que la
 * configuration eslint du projet refuse.
 *
 * À noter : F11 est le plein écran du navigateur, qui ne renseigne pas
 * `document.fullscreenElement`. Les deux mènent au même résultat visuel mais
 * ne se voient pas l'un l'autre — d'où une formulation prudente à l'écran.
 */
function subscribe(onChange: () => void): () => void {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}

export function useIsFullscreen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => document.fullscreenElement !== null,
    () => false,
  );
}

export async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    // Refusé par le navigateur (pas de geste utilisateur, politique de la
    // page) : le bouton ne fait rien plutôt que de casser l'écran.
  }
}
