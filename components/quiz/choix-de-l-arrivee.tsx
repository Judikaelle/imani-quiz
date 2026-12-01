"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { ARRIVEES, ARRIVEE_PAR_DEFAUT } from "@/lib/arrivee";
import { readArrivee, writeArrivee } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";

/**
 * L'animation d'arrivée des titres, boutons et cartes — voir lib/arrivee.ts.
 *
 * Un aperçu la rejoue à chaque choix : une animation se choisit en la
 * regardant, pas en lisant son nom.
 */
export function ChoixDeLArrivee() {
  const t = useT().options;
  const arrivee = useReglage(readArrivee, ARRIVEE_PAR_DEFAUT);
  // Changer la clé remonte l'aperçu, et rejoue son animation.
  const [prise, setPrise] = useState(0);
  const choisie = ARRIVEES.find((a) => a.id === arrivee) ?? ARRIVEES[0];

  return (
    <div className="candy-card p-6">
      <p className="text-lg font-black">{t.arrivee.titre}</p>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        {t.arrivee.aide}
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t.arrivee.titre}>
        {ARRIVEES.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => {
              writeArrivee(a.id);
              setPrise((n) => n + 1);
            }}
            aria-pressed={arrivee === a.id}
            className="candy-btn px-4 py-2 text-sm"
            style={
              arrivee === a.id
                ? { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }
                : { background: "var(--card)", borderColor: "var(--border)" }
            }
          >
            {t.arrivees[a.id].nom}
          </button>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-4">
        <span key={prise} className="ui-arrivee candy-btn inline-block px-5 py-2 text-sm text-[var(--candy-ink)]" style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }} data-apercu-arrivee="">
          {t.arrivee.apercu}
        </span>
        <button type="button" onClick={() => setPrise((n) => n + 1)} className="text-xs underline">
          {t.arrivee.rejouer}
        </button>
        <span className="text-xs text-muted-foreground">{t.arrivees[choisie.id].quoi}</span>
      </div>
    </div>
  );
}
