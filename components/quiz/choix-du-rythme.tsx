"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { TEMPOS, readTempo, writeTempo } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";

/**
 * Le rythme du projecteur du duel, réglable — au debug seulement.
 *
 * Il divise l'horloge du projecteur que le Banc d'essai et l'onglet
 * Animations font encore tourner. Il était aussi dans les Options, où il ne
 * réglait plus rien depuis le retrait du duel (4 octobre 2026) : ni le
 * récapitulatif du Multijoueur ni la trappe de la royale ne le lisent. Le
 * seul réglage de temps des Options ne changeait donc rien de ce qu'un joueur
 * voit — retiré le 23 novembre 2026, voir lib/a11y/reglages-sans-effet.test.ts.
 */
export function ChoixDuRythme() {
  // Lu par useReglage et non par useState : le serveur ne voit pas le stockage
  // de l'appareil, et le premier rendu du navigateur ne doit pas le contredire.
  const t = useT().quiz.rythme;
  const tempo = useReglage(readTempo, "normal");

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm font-black">{t.titre}</span>
      <div className="flex flex-wrap gap-2">
        {TEMPOS.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => writeTempo(r.id)}
            aria-pressed={tempo === r.id}
            className="candy-btn px-4 py-2 text-sm"
            style={
              tempo === r.id
                ? { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }
                : { background: "var(--card)", borderColor: "var(--border)" }
            }
          >
            {t.tempos[r.id]}
          </button>
        ))}
      </div>
      <span className="text-xs text-muted-foreground">{t.aide}</span>
    </div>
  );
}
