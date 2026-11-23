"use client";

import { BLOCS_REGLABLES, type ReglageReveal } from "@/lib/reveal/reglage";
import { CHAMPS_DU_BLOC } from "@/lib/reveal/reglages-du-bloc";
import type { BlocDeScene } from "@/lib/reveal/vise";

/**
 * Les blocs de la scène, listés.
 *
 * On les désignait en les cliquant sur la scène, ce qui est le bon geste — sauf
 * pour ceux qui n'y sont pas. La course des temps ne se glisse que quand les
 * deux ont juste, la courbe ferme la dernière question, un sticker paraît deux
 * secondes : pour régler l'un d'eux il fallait d'abord monter le scénario qui
 * le fait paraître, puis se placer au bon endroit de la frise, puis viser.
 *
 * Cette liste est l'autre porte. Elle remplace l'onglet « Placement », qui
 * alignait trente curseurs — trois par bloc — sans dire à quoi ils
 * appartenaient : le placement est un réglage DU bloc, il se règle là où sont
 * les autres.
 */
export function PanneauBlocs({
  reglage,
  onChoisir,
}: {
  reglage: ReglageReveal;
  onChoisir: (bloc: BlocDeScene) => void;
}) {
  /** Un bloc a-t-il été déplacé ? De quoi retrouver ce qu'on a bougé. */
  const deplace = (bloc: (typeof BLOCS_REGLABLES)[number]) => {
    const p = reglage.placements[bloc];
    return p.dx !== 0 || p.dy !== 0 || p.echelle !== 1;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-black">Les blocs de la scène</h2>
        <p className="text-[calc(0.7rem*var(--echelle-texte,1))] leading-snug text-muted-foreground">
          Tout ce qui touche un bloc, sous les yeux : où il se pose, sa taille, ses temps, ses
          couleurs, ses animations. Les cliquer sur la scène mène au même endroit — cette liste
          atteint aussi ceux qui n&apos;y sont pas en ce moment.
        </p>
      </div>

      <ul className="flex flex-col gap-1.5">
        {BLOCS_REGLABLES.map((bloc) => (
          <li key={bloc}>
            <button
              type="button"
              onClick={() => onChoisir(bloc)}
              className="flex w-full flex-col gap-0.5 rounded-xl border-2 border-border bg-card px-3 py-2 text-left transition hover:opacity-80"
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-black">{CHAMPS_DU_BLOC[bloc].nom}</span>
                {deplace(bloc) && (
                  <span className="shrink-0 text-[calc(0.6rem*var(--echelle-texte,1))] font-bold" style={{ color: "var(--candy-magic)" }}>
                    déplacé
                  </span>
                )}
              </span>
              <span className="text-[calc(0.65rem*var(--echelle-texte,1))] leading-snug text-muted-foreground">{CHAMPS_DU_BLOC[bloc].quoi}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
