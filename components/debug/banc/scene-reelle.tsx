"use client";

import { useMemo } from "react";
import { DuelReveal } from "@/components/quiz/duel-reveal";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { etatDeBanc } from "@/lib/reveal/etat-fabrique";
import type { ReglageApparence } from "@/lib/reveal/reglage";
import type { QuestionDuBanc } from "@/lib/reveal/partie-fabriquee";

/**
 * Le vrai projecteur, posé dans le cadre du banc.
 *
 * On ne règle bien que ce qu'on voit. Le banc dessinait sa propre scène — des
 * rectangles à la place des blocs — ce qui suffisait à placer des durées mais
 * ne disait pas ce que le projecteur en ferait. Ici c'est le composant du
 * jeu, avec le vrai barème et le vrai scénario : ce qu'on regarde est ce qui
 * s'affichera en partie.
 *
 * Deux choses le distinguent d'une partie, et elles sont portées par des
 * props du composant lui-même plutôt que par une copie : son horloge est
 * imposée par le curseur du banc, et ses commandes se taisent — le banc a son
 * propre transport, et l'espace y sert déjà à avancer d'un temps.
 */

/**
 * La largeur d'écran que la scène fait semblant d'avoir.
 *
 * Le projecteur est dessiné pour un écran entier. Réduit à la largeur du
 * cadre du banc, il reste haut — assez pour repousser le transport hors de
 * vue. En le faisant se croire sur un écran large, on le rend plus petit et
 * plus proche de ce qu'un joueur voit vraiment : un 1600 de large, pas un
 * navigateur de portable.
 */
export const LARGEUR_DE_REFERENCE = 1600;

/**
 * La hauteur qui va avec, soit un seize-neuvièmes.
 *
 * Une fenêtre, et non une mesure : le projecteur réserve la place de ses
 * temps à venir, donc mesurer son contenu donnait un cadre très haut et vide
 * au début, qui repoussait le transport hors de vue. Lui donner les
 * proportions d'un écran est plus juste — c'est ce qu'il aura en partie — et
 * ce qui dépasse est coupé comme un écran le couperait.
 */
export const HAUTEUR_DE_REFERENCE = 900;

export function SceneReelle({
  questions,
  index,
  tMs,
  enonce,
  largeurDuCadre,
  apparence,
}: {
  questions: QuestionDuBanc[];
  index: number;
  tMs: number;
  enonce: string;
  /** Mesurée par le banc : c'est elle qui donne l'échelle. */
  largeurDuCadre: number;
  /** Celle qu'on est en train de régler, et non celle que sert le jeu. */
  apparence: ReglageApparence;
}) {
  const etat = useMemo(
    () => etatDeBanc(questions, index, tMs, enonce, { mien: null, sien: null }),
    [questions, index, tMs, enonce],
  );

  // Une mise à l'échelle plutôt qu'une mise en page réduite : le projecteur
  // doit garder ses proportions, sinon le banc réglerait des tailles qui ne
  // seraient pas celles du jeu.
  const echelle = largeurDuCadre > 0 ? Math.min(1, largeurDuCadre / LARGEUR_DE_REFERENCE) : 0.5;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        style={{
          width: LARGEUR_DE_REFERENCE,
          height: HAUTEUR_DE_REFERENCE,
          transform: `scale(${echelle})`,
          transformOrigin: "top left",
        }}
      >
        <DuelReveal
          state={etat}
          isHost
          myUsername="Toi"
          opponentUsername="Pierre"
          onStart={() => {}}
          onVote={() => {}}
          onSkipTo={() => {}}
          onDone={() => {}}
          playFx={(() => {}) as (name: DuelSound, gain?: number) => void}
          elapsedMsImpose={tMs}
          sansCommandes
          apparence={apparence}
        />
      </div>
    </div>
  );
}
