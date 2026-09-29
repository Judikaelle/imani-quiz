"use client";

import { useEffect, useState } from "react";
import { mesSignalementsAction } from "@/app/signalements/actions";
import { rapporterErreur } from "@/lib/erreurs/rapport";
import type { MonSignalement } from "@/lib/signalements/queries";

/**
 * Émis à chaque signalement posé ou retiré : ce qui liste les signalements de
 * la partie se relit — un drapeau levé dans le récapitulatif doit paraître
 * dans la carte des raisons sans recharger.
 */
export const EVENEMENT_SIGNALEMENTS = "tricky:signalements";

/**
 * Ce que j'ai signalé dans cette partie, tel que le serveur le connaît — et
 * non une mémoire du navigateur : un drapeau levé avant un rechargement y
 * figure quand même. `null` tant que la première lecture n'est pas revenue.
 */
export function useMesSignalements(partieId: string): MonSignalement[] | null {
  const [liste, setListe] = useState<MonSignalement[] | null>(null);
  useEffect(() => {
    let vivant = true;
    const relire = () =>
      mesSignalementsAction(partieId)
        .then((l) => vivant && setListe(l))
        .catch((e: unknown) => rapporterErreur(e, "lire ses signalements"));
    relire();
    window.addEventListener(EVENEMENT_SIGNALEMENTS, relire);
    return () => {
      vivant = false;
      window.removeEventListener(EVENEMENT_SIGNALEMENTS, relire);
    };
  }, [partieId]);
  return liste;
}
