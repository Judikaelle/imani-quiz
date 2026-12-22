"use client";

import { useSyncExternalStore } from "react";

/**
 * Un écran de téléphone : sous la largeur où Tailwind passe à `sm:`.
 *
 * Pour ce que le CSS seul ne peut pas déplacer — un élément rendu ailleurs
 * dans la page, par un portail. Le reste se règle en classes `max-sm:`.
 */
const REQUETE = "(max-width: 639px)";

function abonner(avertir: () => void): () => void {
  const liste = window.matchMedia(REQUETE);
  liste.addEventListener("change", avertir);
  return () => liste.removeEventListener("change", avertir);
}

export function useEcranEtroit(): boolean {
  return useSyncExternalStore(
    abonner,
    () => window.matchMedia(REQUETE).matches,
    // Au rendu serveur, aucun écran : la place de l'ordinateur, la plus courante.
    () => false,
  );
}
