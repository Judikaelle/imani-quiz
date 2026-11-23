"use client";

import { ChampCss, CurseurValeur, Groupe } from "@/components/debug/banc/controles";
import { BORNES_DUNE_ANIMATION, MOT_DE_LANIMATION } from "@/lib/reveal/lexique";
import { type NomDAnimation, NOMS_DANIMATION, REGLAGE_DEFAUT, type ReglageReveal } from "@/lib/reveal/reglage";

/**
 * Ce que durent les animations du projecteur, et comment elles courent.
 *
 * Elles étaient écrites dans `app/globals.css`, une par règle. Même problème
 * que les temps avant qu'ils n'en sortent : pour savoir si un rebond gagne à
 * durer cent millisecondes de plus, il fallait éditer la feuille de style,
 * relancer, et retomber sur le scénario où il se produit.
 *
 * Une durée nulle coupe l'animation net — c'est utile pour savoir ce qu'elle
 * apporte vraiment, et c'est pour ça que la borne basse est à zéro.
 */
/** Quelques courbes qui reviennent, pour ne pas retaper un cubic-bezier de mémoire. */
const COURBES = ["ease-out", "ease-in-out", "linear", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.34, 1.3, 0.5, 1)"];

export function PanneauAnimations({
  reglage,
  onChange,
}: {
  reglage: ReglageReveal;
  onChange: (suite: ReglageReveal) => void;
}) {
  const poser = (nom: NomDAnimation, suite: Partial<{ dureeMs: number; courbe: string }>) =>
    onChange({
      ...reglage,
      animations: { ...reglage.animations, [nom]: { ...reglage.animations[nom], ...suite } },
    });

  return (
    <div className="flex flex-col gap-7">
      {NOMS_DANIMATION.map((nom) => (
        <Groupe key={nom} titre={MOT_DE_LANIMATION[nom].nom}>
          <p className="-mt-1 text-[calc(0.7rem*var(--echelle-texte,1))] leading-snug text-muted-foreground">{MOT_DE_LANIMATION[nom].quoi}</p>
          <CurseurValeur
            libelle="durée"
            cle={nom}
            quoi="À zéro, l'animation ne joue plus — de quoi voir ce qu'elle apportait."
            valeur={reglage.animations[nom].dureeMs}
            defaut={REGLAGE_DEFAUT.animations[nom].dureeMs}
            {...BORNES_DUNE_ANIMATION}
            onChange={(dureeMs) => poser(nom, { dureeMs })}
          />
          <ChampCss
            libelle="courbe"
            cle={nom}
            quoi="Une valeur CSS libre : un mot-clé ou un cubic-bezier."
            valeur={reglage.animations[nom].courbe}
            onChange={(courbe) => poser(nom, { courbe })}
          />
          <div className="flex flex-wrap gap-1">
            {COURBES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => poser(nom, { courbe: c })}
                aria-pressed={reglage.animations[nom].courbe === c}
                className="rounded border-2 px-1.5 py-0.5 font-mono text-[calc(0.6rem*var(--echelle-texte,1))]"
                style={
                  reglage.animations[nom].courbe === c
                    ? { borderColor: "var(--candy-gold)", color: "var(--foreground)" }
                    : { borderColor: "var(--border)", color: "var(--muted-foreground)" }
                }
              >
                {c}
              </button>
            ))}
          </div>
        </Groupe>
      ))}
    </div>
  );
}
