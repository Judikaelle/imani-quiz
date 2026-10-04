"use client";

import { useCallback } from "react";
import { rapporterErreur } from "@/lib/erreurs/rapport";

/**
 * Un geste envoyé au serveur — et, quand l'écran sonde, un relevé aussitôt
 * après, pour voir son clic pris en compte sans attendre la seconde suivante.
 *
 * Il était écrit dans chaque écran de partie, avec la même relance et le même
 * rapport d'erreur. Le relevé passe par le sondage lui-même et non par une
 * requête à part : la réponse lente de l'une écrasait la plus récente de
 * l'autre (voir gardeDeFraicheur, lib/reseau/sondage.ts). La Battle Royale
 * s'en passe : elle ne reparle au serveur qu'à ses charnières.
 */
export function useEnvoyer(contexte: string, relever?: () => Promise<unknown>) {
  return useCallback(
    (geste: Promise<unknown>, quoi: string) =>
      (relever ? geste.then(relever) : geste).catch((e: unknown) => rapporterErreur(e, `${contexte} — ${quoi}`)),
    [contexte, relever],
  );
}
