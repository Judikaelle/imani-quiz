import type { Confidence } from "@/lib/quiz/confidence";

/**
 * De quoi fabriquer une partie finie, pour tomber sur un vrai reveal.
 *
 * Le panneau Projecteur monte les composants un à un, ce qui reste le moyen le
 * plus court de regarder une animation. Mais il ne dit rien de l'enchaînement :
 * la suite des stickers, les points qui s'additionnent d'une question à
 * l'autre, la frise des temps, l'écran de fin. Pour ça il faut une partie —
 * alors on en fabrique une, terminée d'avance, et on ouvre son reveal.
 *
 * Ce fichier ne touche pas la base : il décrit seulement ce qu'on veut voir,
 * pour que le panneau (côté navigateur) et l'action serveur parlent de la même
 * chose. L'écriture est dans app/debug/actions.ts.
 */

export type ReglageJoueur = {
  juste: boolean;
  confiance: Confidence;
  /** Temps de réponse en ms, ou null pour « n'a pas répondu ». */
  ms: number | null;
};

export type ReglageQuestion = {
  moi: ReglageJoueur;
  lui: ReglageJoueur;
  /**
   * Quand les deux se trompent : sur la même réponse, ou chacun sur la sienne ?
   *
   * Ça ne change rien aux points et tout au récit — deux erreurs identiques
   * sont une question piégeuse, dont la chute est commune ; deux erreurs
   * différentes sont deux joueurs perdus chacun de son côté, et le projecteur
   * les raconte l'un après l'autre. Sans ce réglage, le Banc ne pourrait
   * montrer qu'un des deux déserts.
   */
  memeErreur: boolean;
};

/** Bornes du formulaire — au-delà, ce n'est plus une partie qu'on regarde. */
export const DEBUG_REVEAL_MIN = 1;
export const DEBUG_REVEAL_MAX = 7;

const CONFIANCES: Confidence[] = ["low", "unsure", "medium", "high", "certain"];

/** Une chance sur douze de sécher la question : assez rare pour ne pas fausser le tirage. */
const PART_SANS_REPONSE = 1 / 12;

function joueurAleatoire(limitMs: number, alea: () => number): ReglageJoueur {
  const sansReponse = alea() < PART_SANS_REPONSE;
  return {
    juste: !sansReponse && alea() < 0.55,
    confiance: CONFIANCES[Math.floor(alea() * CONFIANCES.length)],
    // Jamais tout à fait zéro ni tout à fait la limite : les deux extrêmes
    // donnent des frises dégénérées qu'on ne verra pas en partie.
    ms: sansReponse ? null : Math.round(limitMs * (0.08 + alea() * 0.84)),
  };
}

/**
 * Tire une partie au hasard.
 *
 * `alea` est injectable pour que les tests puissent tirer sans hasard — et
 * accessoirement pour rejouer un tirage à l'identique un jour.
 */
export function reglagesAleatoires(nombre: number, limitMs: number, alea: () => number = Math.random): ReglageQuestion[] {
  const combien = Math.min(DEBUG_REVEAL_MAX, Math.max(DEBUG_REVEAL_MIN, Math.floor(nombre)));
  return Array.from({ length: combien }, () => ({
    moi: joueurAleatoire(limitMs, alea),
    lui: joueurAleatoire(limitMs, alea),
    // Une fois sur trois : c'est à peu près ce que donne un quiz à quatre
    // propositions quand deux joueurs se trompent chacun de son côté.
    memeErreur: alea() < 1 / 3,
  }));
}

/** Le réglage neutre d'où part le formulaire : les deux justes, à mi-chrono. */
export function reglageParDefaut(limitMs: number): ReglageQuestion {
  const joueur = (ms: number): ReglageJoueur => ({ juste: true, confiance: "medium", ms });
  return { moi: joueur(Math.round(limitMs * 0.4)), lui: joueur(Math.round(limitMs * 0.6)), memeErreur: false };
}

/**
 * Ramène un réglage venu du navigateur dans ce que la base accepte.
 *
 * L'action serveur est une adresse comme une autre : ce qu'elle reçoit n'a pas
 * forcément traversé le formulaire. Un temps négatif ou hors chrono passerait
 * jusqu'au barème, qui compterait une saignée sur une question jamais jouée.
 */
export function assainirReglages(reglages: ReglageQuestion[], limitMs: number): ReglageQuestion[] {
  const joueur = (j: ReglageJoueur): ReglageJoueur => ({
    juste: !!j.juste && j.ms !== null,
    confiance: CONFIANCES.includes(j.confiance) ? j.confiance : "medium",
    ms: j.ms === null || !Number.isFinite(j.ms) ? null : Math.min(limitMs, Math.max(0, Math.round(j.ms))),
  });
  return reglages
    .slice(0, DEBUG_REVEAL_MAX)
    .map((r) => ({ moi: joueur(r.moi), lui: joueur(r.lui), memeErreur: !!r.memeErreur }));
}

/** Les formats que le formulaire propose. Sept questions suffisent à voir un reveal complet. */
export const COMBIEN_DE_QUESTIONS = [1, 3, 5, 7];

/**
 * Les crans à montrer, la longueur du moment comprise.
 *
 * Les cas écrits d'avance du Banc font quatre questions, qui ne figurent pas
 * dans les formats proposés : sans ce rattrapage, le réglage n'aurait aucun
 * cran allumé et donnerait à croire qu'il ne sait pas ce qu'il affiche.
 */
export function formatsProposes(combien: number): number[] {
  return [...new Set([...COMBIEN_DE_QUESTIONS, combien])].sort((a, b) => a - b);
}

/** Allonge ou raccourcit la partie sans perdre les réglages déjà posés. */
export function ajuster(partie: ReglageQuestion[], combien: number, limitMs: number): ReglageQuestion[] {
  return Array.from({ length: combien }, (_, i) => partie[i] ?? reglageParDefaut(limitMs));
}
