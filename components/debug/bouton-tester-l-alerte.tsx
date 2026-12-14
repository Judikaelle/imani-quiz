"use client";

import { useState, useTransition } from "react";
import { testerLAlerteAction } from "@/app/debug/actions";
import { PETIT_BOUTON } from "./coque";

/** Envoie un message d'essai sur le salon Discord, et dit si Discord l'a reçu. */
export function BoutonTesterLAlerte() {
  const [enCours, demarrer] = useTransition();
  const [reponse, setReponse] = useState<boolean | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        disabled={enCours}
        onClick={() => demarrer(async () => setReponse(await testerLAlerteAction().catch(() => false)))}
        className={PETIT_BOUTON}
      >
        {enCours ? "Envoi…" : "Tester l'alerte"}
      </button>
      {reponse !== null && (
        <span role="status" className={`text-[12.5px] ${reponse ? "text-(--vert)" : "text-(--rouge)"}`}>
          {reponse ? "Reçu par Discord ✓" : "Discord n'a pas accepté le message — vérifier le webhook."}
        </span>
      )}
    </div>
  );
}
