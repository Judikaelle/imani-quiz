"use client";

import type { CSSProperties } from "react";
import { aLHeure, retard } from "@/components/royale/a-l-heure";
import type { EtatDePassage, ProfilDePassage } from "@/lib/multi/passages";

/**
 * Le passage d'écran du Battle Royale : un volet jaune, sans mot.
 *
 * HORIZONTAL vers la question suivante — il entre par la gauche, tient, sort
 * par la droite. Il y avait aussi le VERTICAL vers la bonne réponse, que
 * Pierre a choisi le 10 octobre 2026 à la place du voile, du rideau et du
 * travelling au choix, puis demandé de retirer le 14 : la trappe part
 * désormais sans volet. Le composant sait encore peindre les deux sens.
 *
 * NE DÉCIDE RIEN. La phase et le temps qui s'y est écoulé viennent de
 * `passageDEntree` ou `passageDeSortie` (lib/multi/passages.ts), relus à
 * chaque battement de l'horloge. L'animation est montée avec un retard
 * NÉGATIF — le temps déjà passé dans sa phase —, posé UNE fois (`aLHeure`) :
 * réécrit à chaque battement, il la faisait courir deux fois trop vite.
 */
export function VoletDeRoyale({
  sens,
  profil,
  etat,
}: {
  sens: "vertical" | "horizontal";
  profil: ProfilDePassage;
  etat: EtatDePassage;
}) {
  if (etat.phase === null) return null;
  const style: CSSProperties =
    etat.phase === "tient" ? {} : { animationDuration: `${etat.phase === "ferme" ? profil.fermeMs : profil.ouvreMs}ms` };
  return (
    <div
      ref={aLHeure(etat.phase, retard(etat.depuisPhaseMs))}
      aria-hidden="true"
      data-passage={sens}
      data-phase={etat.phase}
      className="royale-volet"
      style={style}
    />
  );
}
