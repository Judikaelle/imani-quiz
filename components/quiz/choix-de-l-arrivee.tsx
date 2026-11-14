"use client";

import { useState } from "react";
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
  const arrivee = useReglage(readArrivee, ARRIVEE_PAR_DEFAUT);
  // Changer la clé remonte l'aperçu, et rejoue son animation.
  const [prise, setPrise] = useState(0);
  const choisie = ARRIVEES.find((a) => a.id === arrivee) ?? ARRIVEES[0];

  return (
    <div className="candy-card p-6">
      <p className="text-lg font-black">Animation d&apos;arrivée</p>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        Comment les titres, les boutons et les cartes arrivent à l&apos;écran.
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Animation d'arrivée">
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
            {a.nom}
          </button>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-4">
        <span key={prise} className="ui-arrivee candy-btn inline-block px-5 py-2 text-sm text-[var(--candy-ink)]" style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }} data-apercu-arrivee="">
          Aperçu
        </span>
        <button type="button" onClick={() => setPrise((n) => n + 1)} className="text-xs underline">
          Rejouer
        </button>
        <span className="text-xs text-muted-foreground">{choisie.quoi}</span>
      </div>
    </div>
  );
}
