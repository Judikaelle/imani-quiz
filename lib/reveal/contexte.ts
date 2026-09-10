/**
 * Ce que le projecteur sait, à l'instant où il le sait.
 *
 * Extrait de duel-reveal.tsx pour que le Banc s'en serve aussi : un banc
 * d'essai qui calculerait ses macarons autrement que le jeu réglerait autre
 * chose que le jeu. Une seule définition, et les deux voient la même partie.
 *
 * La règle qui gouverne tout le fichier : CHAQUE CHAMP EST GARDÉ PAR LE
 * CHAPITRE QUI LE DÉVOILE. Un macaron qui lirait une certitude avant que le
 * projecteur ne l'annonce vendrait la mèche — c'est déjà ce que la série
 * évitait à sa façon, en ne comptant que les questions révélées.
 */
import type { RevealShown } from "@/lib/duel/reveal-script";
import { serieALaQuestion } from "@/lib/duel/serie";
import { type Confidence, CONFIDENCE_RANK } from "@/lib/quiz/confidence";
import type { ContexteMacaron } from "@/lib/reveal/declencheur";
import type { ContextesDuDuel } from "@/lib/reveal/macarons";

/** Tout ce qu'il faut savoir d'une question pour en tirer les deux contextes. */
export interface FaitsDuProjecteur {
  /** L'historique de justesse de chaque côté, une case par question du duel. */
  correctsMien: (boolean | null)[];
  correctsSien: (boolean | null)[];
  /** Le rang de la question en cours dans le duel. */
  index: number;
  justeMien: boolean | null;
  justeSien: boolean | null;
  certitudeMien: Confidence | null;
  certitudeSien: Confidence | null;
  msMien: number | null;
  msSien: number | null;
  /** Les totaux avant et après les points de cette question. */
  avantMien: number;
  avantSien: number;
  apresMien: number;
  apresSien: number;
  changementDeTete: boolean;
  derniere: boolean;
}

const rang = (c: Confidence | null) => (c ? CONFIDENCE_RANK[c] : -1);

/**
 * Les deux contextes d'une question, un par colonne.
 *
 * Chacun est écrit du point de vue de son côté : `serie` est la sienne,
 * `serieAdverse` celle d'en face. Le catalogue peut alors dire « quand la
 * série atteint 2 » sans savoir de quel joueur il parle — c'est `cible` qui
 * choisit la colonne.
 */
export function contextesDuProjecteur(f: FaitsDuProjecteur, shown: RevealShown): ContextesDuDuel {
  // La série a le droit de compter la question en cours dès que ses points
  // sont donnés, et pas avant : plus tôt, elle dirait qui a bon.
  const jusqua = shown.points ? f.index : f.index - 1;
  const serieMien = serieALaQuestion(f.correctsMien, jusqua);
  const serieSien = serieALaQuestion(f.correctsSien, jusqua);
  // Les temps ne sortent qu'avec la frise ou le décompte, qui les montrent.
  const tempsVisibles = shown.timeline || shown.points;

  const cote = (mien: boolean): ContexteMacaron => ({
    serie: mien ? serieMien : serieSien,
    serieAdverse: mien ? serieSien : serieMien,
    juste: shown.answer ? (mien ? f.justeMien : f.justeSien) : null,
    justeAdverse: shown.answer ? (mien ? f.justeSien : f.justeMien) : null,
    certitude: (mien ? shown.stakeA : shown.stakeB) ? rang(mien ? f.certitudeMien : f.certitudeSien) : -1,
    certitudeAdverse: (mien ? shown.stakeB : shown.stakeA) ? rang(mien ? f.certitudeSien : f.certitudeMien) : -1,
    msReponse: tempsVisibles ? (mien ? f.msMien : f.msSien) : null,
    msAdverse: tempsVisibles ? (mien ? f.msSien : f.msMien) : null,
    changementDeTete: shown.points && f.changementDeTete,
    // Avant le décompte, le classement est celui d'avant la question : dire
    // qui mène avec des points que le projecteur n'a pas encore donnés
    // reviendrait à annoncer le résultat.
    meneur: shown.points
      ? (mien ? f.apresMien >= f.apresSien : f.apresSien >= f.apresMien)
      : (mien ? f.avantMien >= f.avantSien : f.avantSien >= f.avantMien),
    derniereQuestion: f.derniere,
  });

  return { mien: cote(true), sien: cote(false) };
}
