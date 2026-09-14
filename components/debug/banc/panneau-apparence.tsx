"use client";

import { ChampCouleur } from "@/components/debug/banc/champ-couleur";
import { CurseurValeur, Groupe } from "@/components/debug/banc/controles";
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
 * Déduit plutôt qu'énuméré : depuis que l'apparence porte aussi des couleurs,
 * une liste écrite à la main aurait laissé passer une teinte dans un curseur,
 * et le compilateur n'aurait rien eu à en dire.
 */
type CleTaille = { [K in keyof ReglageApparence]: ReglageApparence[K] extends number ? K : never }[keyof ReglageApparence];

const TAILLES: [CleTaille, string, string, number, number, number, string][] = [
  ["macaronPx", "taille d'un macaron", "Son diamètre. 96 px est la valeur d'origine.", 40, 180, 2, "px"],
  ["macaronTexte", "texte d'un macaron", "L'emoji et son mot, autour de leur taille d'origine.", 0.6, 2, 0.05, "×"],
  ["enonceTexte", "texte de l'énoncé", "La plus grosse chose à l'écran pendant la lecture.", 0.7, 2.2, 0.05, "×"],
  ["colonnesTexte", "texte des colonnes", "Les noms, les annonces et les réponses, des deux côtés.", 0.7, 1.8, 0.05, "×"],
  ["scoreTexte", "texte des scores", "Les deux nombres en tête de scène.", 0.7, 2, 0.05, "×"],
  ["blocRayon", "arrondi des blocs", "L'allure générale y tient beaucoup. 1.35 rem est l'origine.", 0, 3, 0.05, "rem"],
];

/** Les teintes, avec ce qu'elles peignent. */
const COULEURS: [Extract<keyof ReglageApparence, `couleur${string}`>, string, string][] = [
  ["couleurMien", "ta couleur", "Ta colonne, ton nom, ton score."],
  ["couleurSien", "celle de l'adversaire", "La colonne d'en face."],
  ["couleurJuste", "une bonne réponse", "Le verdict quand c'est juste."],
  ["couleurRate", "une réponse ratée", "Le verdict quand c'est manqué."],
];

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
        {TAILLES.map(([cle, libelle, quoi, min, max, pas, unite]) => (
          <CurseurValeur
            key={cle}
            libelle={libelle}
            quoi={quoi}
            valeur={reglage.apparence[cle]}
            defaut={REGLAGE_DEFAUT.apparence[cle]}
            min={min}
            max={max}
            pas={pas}
            unite={unite}
            onChange={(v) => poser(cle, v)}
          />
        ))}
      </Groupe>

      <Groupe titre="Les couleurs">
        {COULEURS.map(([cle, libelle, quoi]) => (
          <ChampCouleur
            key={cle}
            libelle={libelle}
            quoi={quoi}
            valeur={reglage.apparence[cle]}
            // Les trois autres : une couleur ne se juge pas seule, elle se
            // juge contre celles qui seront à côté d'elle à l'écran.
            voisines={COULEURS.filter(([c]) => c !== cle).map(([c, nom]) => ({ nom, valeur: reglage.apparence[c] }))}
            onChange={(v) => poser(cle, v)}
          />
        ))}
      </Groupe>
    </div>
  );
}
