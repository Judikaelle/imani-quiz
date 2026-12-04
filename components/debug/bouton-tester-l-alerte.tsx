"use client";

import { useState, useTransition } from "react";
import { testerLAlerteAction } from "@/app/debug/actions";

/** Envoie un message d'essai sur le salon Discord, et dit si Discord l'a reçu. */
export function BoutonTesterLAlerte() {
  const [enCours, demarrer] = useTransition();
  const [reponse, setReponse] = useState<boolean | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={enCours}
        onClick={() => demarrer(async () => setReponse(await testerLAlerteAction().catch(() => false)))}
        className="candy-btn px-4 py-2 text-sm disabled:opacity-60"
        style={{ background: "var(--card)" }}
      >
        {enCours ? "Envoi…" : "Tester l'alerte"}
      </button>
      {reponse !== null && (
        <span role="status" className="text-xs font-bold" style={{ color: reponse ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}>
          {reponse ? "Reçu par Discord ✓" : "Discord n'a pas accepté le message — vérifier le webhook."}
        </span>
      )}
    </div>
  );
}
