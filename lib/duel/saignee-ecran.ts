import { DUEL_STAKE_GRACE_SECONDS } from "@/lib/duel/chrono";
import { SAIGNEE_INTERVAL_MS, SAIGNEE_TICS_PAR_PALIER, saigneePour } from "@/lib/duel/scoring";

/**
 * Ce que la saignée montre à l'écran, hors React.
 *
 * Elle ne se voyait que par une ligne de texte rouge : l'écran avait l'air
 * figé, et l'on croyait la question bloquée. Le compteur, la vignette, la
 * barre et les pièces la montrent COULER — et tous lisent ici les mêmes
 * nombres que le barème (`saigneePour`), pour ne jamais annoncer une perte
 * que le score ne retiendra pas.
 */

/** Le montant du tic numéro `k` (à partir de 1) : un point de plus tous les trois tics. */
export function montantDuTic(k: number): number {
  return Math.ceil(Math.max(1, k) / SAIGNEE_TICS_PAR_PALIER);
}

export const GRACE_MS = DUEL_STAKE_GRACE_SECONDS * 1000;

export interface EtatDeSaignee {
  /** Ce qui est déjà perdu. */
  cumul: number;
  /** Combien de tics sont tombés. */
  tics: number;
  /** Le montant du prochain tic, ou null une fois la grâce écoulée. */
  prochain: number | null;
  /** Où en est le tic en cours, de 0 à 1 : l'anneau du compteur. */
  fraction: number;
  /** Où en est la grâce, de 0 à 1 : la vignette et la barre. */
  progres: number;
  /** La grâce est écoulée : la question est fermée. */
  fermee: boolean;
}

/**
 * La saignée, `retardMs` après la fin du chrono.
 *
 * Bornée à la grâce : au-delà, la question est fermée et plus rien ne coule.
 */
export function etatDeSaignee(retardMs: number): EtatDeSaignee {
  const t = Math.max(0, Math.min(retardMs, GRACE_MS));
  const fermee = retardMs >= GRACE_MS;
  const tics = Math.floor(t / SAIGNEE_INTERVAL_MS);
  return {
    cumul: saigneePour(t),
    tics,
    prochain: fermee ? null : montantDuTic(tics + 1),
    fraction: fermee ? 1 : (t % SAIGNEE_INTERVAL_MS) / SAIGNEE_INTERVAL_MS,
    progres: t / GRACE_MS,
    fermee,
  };
}

/**
 * Ce que la saignée prend VRAIMENT à un score affiché, et combien de pièces
 * s'en envolent au dernier tic.
 *
 * À l'Entraînement, la saignée se prend sur le score déjà acquis et jamais
 * au-delà (`scoreSeance`, lib/solo/scoring.ts) : un score à zéro n'a rien à
 * perdre. Sans cette borne, l'écran annonçait un total négatif que la
 * correction n'aurait jamais retenu.
 */
export function perteSurLeScore(points: number, etat: EtatDeSaignee | null): { perte: number; pieces: number } {
  if (!etat) return { perte: 0, pieces: 0 };
  const perdu = (cumul: number) => Math.min(Math.max(0, cumul), Math.max(0, points));
  const montant = etat.tics > 0 ? montantDuTic(etat.tics) : 0;
  return { perte: perdu(etat.cumul), pieces: perdu(etat.cumul) - perdu(etat.cumul - montant) };
}


/**
 * L'état de saignée tel qu'on a le droit de le MONTRER à un score donné.
 *
 * `etatDeSaignee` dit ce que le temps a fait courir ; il ne sait rien du
 * score, donc son `cumul` est la saignée brute. Le compteur de points passait
 * par `perteSurLeScore` et disait vrai, mais le badge affichait ce cumul brut
 * — et la phrase aussi. Sur le même écran, à zéro point, le compteur disait
 * « 0 pts » pendant que le badge annonçait « −30 ». Signalé par Pierre le
 * 13 novembre 2026, à la deuxième question d'une séance.
 *
 * Tout ce qui s'affiche passe donc par ici d'abord. `prochain` tombe à zéro
 * quand il ne reste rien à prendre : annoncer le prochain prélèvement n'a de
 * sens que s'il aura lieu.
 */
export function saigneeVue(etat: EtatDeSaignee | null, points: number): EtatDeSaignee | null {
  if (!etat) return null;
  const aPerdre = Math.max(0, points);
  const cumul = Math.min(etat.cumul, aPerdre);
  const restant = aPerdre - cumul;
  return { ...etat, cumul, prochain: etat.prochain === null ? null : Math.min(etat.prochain, restant) };
}
