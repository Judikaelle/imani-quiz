"use client";

import { useState, useTransition } from "react";
import { CHRONO_MS, TableauDeLaPartie } from "@/components/debug/partie-editable";
import { ajuster, type ReglageQuestion } from "@/lib/debug/reveal";

/**
 * Le formulaire d'une partie fabriquée de toutes pièces.
 *
 * Le même pour le projecteur et pour le récapitulatif : les deux écrans se
 * regardent sur la même partie, et n'ont pas à demander deux fois les mêmes
 * réglages. Seule change la porte qu'on ouvre à la fin.
 *
 * Le tableau lui-même est parti dans partie-editable.tsx, que le Banc ouvre
 * en fenêtre pour régler le reveal sur une situation choisie plutôt que sur
 * un cas écrit d'avance.
 *
 * Rien n'est simulé en aval — la partie s'écrit dans les mêmes tables qu'une
 * vraie et se relit par le même code, si bien que ce qu'on voit ensuite est
 * le vrai écran et non une maquette.
 */

export function PartieReglable({
  titre,
  quoi,
  libelleBouton,
  ouvrir,
  libelleSecond,
  ouvrirSecond,
}: {
  titre: string;
  quoi: string;
  libelleBouton: string;
  /** L'action serveur qui fabrique la partie et redirige vers l'écran voulu. */
  ouvrir: (reglages: ReglageQuestion[]) => Promise<void>;
  /**
   * La seconde porte, s'il y en a une.
   *
   * Le projecteur et le récapitulatif se regardent sur la MÊME partie, et
   * avaient chacun leur onglet : on remplissait donc deux fois le même
   * tableau pour comparer deux écrans du même déroulé.
   */
  libelleSecond?: string;
  ouvrirSecond?: (reglages: ReglageQuestion[]) => Promise<void>;
}) {
  const [partie, setPartie] = useState<ReglageQuestion[]>(() => ajuster([], 3, CHRONO_MS));
  const [enCours, demarrer] = useTransition();

  return (
      <section>
        <div className="mb-3 flex flex-wrap items-baseline gap-4">
          <h2 className="text-xl font-black">{titre}</h2>
          <p className="text-xs text-muted-foreground">{quoi}</p>
        </div>

        <TableauDeLaPartie partie={partie} onChange={setPartie} />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={enCours}
            onClick={() => demarrer(async () => void (await ouvrir(partie)))}
            className="candy-btn px-5 py-2.5 text-sm text-white disabled:opacity-50"
            style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
          >
            {enCours ? "On fabrique…" : libelleBouton}
          </button>
          {libelleSecond && ouvrirSecond && (
            <button
              type="button"
              disabled={enCours}
              onClick={() => demarrer(async () => void (await ouvrirSecond(partie)))}
              className="candy-btn bg-card px-5 py-2.5 text-sm disabled:opacity-50"
            >
              {libelleSecond}
            </button>
          )}
          <span className="text-xs text-muted-foreground">
            Les questions sont tirées du corpus, hors des derniers duels joués — comme une vraie partie.
          </span>
        </div>
      </section>
  );
}
