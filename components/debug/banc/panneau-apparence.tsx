"use client";

import { ChampCouleur } from "@/components/debug/banc/champ-couleur";
import { CurseurValeur, Groupe } from "@/components/debug/banc/controles";
import { BORNES_DE_LAPPARENCE, MOT_DE_LAPPARENCE } from "@/lib/reveal/lexique";
import { REGLAGE_DEFAUT, type ReglageApparence, type ReglageReveal } from "@/lib/reveal/reglage";

/**
 * Les couleurs et les tailles du projecteur.
 *
 * Elles vivaient dans le panneau des temps, qui avait fini par tout contenir
 * sous un onglet qui n'en annonçait qu'une partie. Un onglet nommé « Temps »
 * dans lequel se règle la teinte d'un joueur est un onglet qu'on n'ouvre pas
 * pour régler une teinte.
 */

/**
 * L'ordre des curseurs. Les noms, les phrases et les bornes sont dans
 * lib/reveal/lexique.ts, que le panneau d'un bloc lit aussi — le même réglage
 * portait deux noms selon le chemin par lequel on l'ouvrait.
 */
const TAILLES = ["macaronPx", "macaronTexte", "enonceTexte", "colonnesTexte", "scoreTexte", "blocRayon"] as const;
const COULEURS = ["couleurMien", "couleurSien", "couleurJuste", "couleurRate"] as const;

export function PanneauApparence({
  reglage,
  onChange,
}: {
  reglage: ReglageReveal;
  onChange: (suite: ReglageReveal) => void;
}) {
  const poser = (cle: keyof ReglageApparence, v: number | string) =>
    onChange({ ...reglage, apparence: { ...reglage.apparence, [cle]: v } });

  return (
    <div className="flex flex-col gap-7">
      <Groupe titre="Les tailles">
        {TAILLES.map((cle) => (
          <CurseurValeur
            key={cle}
            libelle={MOT_DE_LAPPARENCE[cle].nom}
            quoi={MOT_DE_LAPPARENCE[cle].quoi}
            valeur={reglage.apparence[cle]}
            defaut={REGLAGE_DEFAUT.apparence[cle]}
            min={BORNES_DE_LAPPARENCE[cle].min}
            max={BORNES_DE_LAPPARENCE[cle].max}
            pas={BORNES_DE_LAPPARENCE[cle].pas}
            unite={BORNES_DE_LAPPARENCE[cle].unite}
            onChange={(v) => poser(cle, v)}
          />
        ))}
      </Groupe>

      <Groupe titre="Les couleurs">
        {COULEURS.map((cle) => (
          <ChampCouleur
            key={cle}
            libelle={MOT_DE_LAPPARENCE[cle].nom}
            quoi={MOT_DE_LAPPARENCE[cle].quoi}
            valeur={reglage.apparence[cle]}
            // Les trois autres : une couleur ne se juge pas seule, elle se
            // juge contre celles qui seront à côté d'elle à l'écran.
            voisines={COULEURS.filter((c) => c !== cle).map((c) => ({ nom: MOT_DE_LAPPARENCE[c].nom, valeur: reglage.apparence[c] }))}
            onChange={(v) => poser(cle, v)}
          />
        ))}
      </Groupe>
    </div>
  );
}
