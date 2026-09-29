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
