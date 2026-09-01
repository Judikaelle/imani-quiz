"use client";

import { useEffect } from "react";
import { rapporterErreur } from "@/lib/erreurs/rapport";

/**
 * L'écoute des erreurs qu'aucune limite de rendu n'attrape.
 *
 * Une limite React ne voit que ce qui casse pendant un rendu. Une erreur dans
 * un gestionnaire d'événement, un `fetch` qui rejette sans être attrapé, une
 * ressource qui manque : rien de tout cela ne l'atteint, et c'est précisément
 * ce qui arrivait sans qu'on le sache.
 *
 * Monté une fois dans la mise en page racine, il ne rend rien.
 */
export function RapporteurErreurs() {
  useEffect(() => {
    const surErreur = (e: ErrorEvent) => rapporterErreur(e.error ?? e.message, "fenêtre");
    const surRejet = (e: PromiseRejectionEvent) => rapporterErreur(e.reason, "promesse non gérée");
    window.addEventListener("error", surErreur);
    window.addEventListener("unhandledrejection", surRejet);
    return () => {
      window.removeEventListener("error", surErreur);
      window.removeEventListener("unhandledrejection", surRejet);
    };
  }, []);

  return null;
}
