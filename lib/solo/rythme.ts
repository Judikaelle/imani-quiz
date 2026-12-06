/**
 * Le rythme d'une séance d'entraînement : son temps de réponse, et la vitesse
 * à laquelle l'énoncé s'écrit avant que le chrono parte.
 *
 * L'Entraînement se disait « à ton rythme » et imposait quinze secondes et
 * vingt caractères par seconde, sans réglage (audit d'accessibilité du
 * 20 novembre 2026). Les deux se choisissent maintenant à la création de la
 * séance, et l'appareil s'en souvient (lib/settings.ts).
 *
 * Seul l'Entraînement les règle : à plusieurs, le temps est celui de la
 * partie, le même pour toute la table.
 *
 * Pur, sans écran : importable du serveur comme d'un test.
 */

import { SANS_LIMITE } from "@/lib/duel/chrono";

/**
 * Le temps de réponse, en secondes. Le premier est celui d'avant, et le
 * défaut ; le dernier, zéro, veut dire « sans limite » (lib/duel/chrono.ts) —
 * pour qui lit ou vise lentement, et ne devrait pas avoir à courir.
 */
export const TEMPS_DE_REPONSE = [15, 30, 60, SANS_LIMITE] as const;
export type TempsDeReponse = (typeof TEMPS_DE_REPONSE)[number];

/**
 * La vitesse de lecture, en pour cent de la durée normale : 150, c'est un
 * énoncé qui s'écrit une fois et demie moins vite, et une relecture une fois
 * et demie plus longue. Rangée en base telle quelle (`solo_session.lecture`).
 */
export const LECTURES = [
  { id: 100, label: "Normale" },
  { id: 150, label: "Posée" },
  { id: 200, label: "Lente" },
] as const;
export type LectureId = (typeof LECTURES)[number]["id"];

export const estTempsDeReponse = (v: unknown): v is TempsDeReponse => TEMPS_DE_REPONSE.some((t) => t === v);
export const estLecture = (v: unknown): v is LectureId => LECTURES.some((l) => l.id === v);

export interface Rythme {
  tempsDeReponse: TempsDeReponse;
  lecture: LectureId;
}

export const RYTHME_PAR_DEFAUT: Rythme = { tempsDeReponse: TEMPS_DE_REPONSE[0], lecture: LECTURES[0].id };

/**
 * Le rythme tel que le serveur l'accepte : chaque valeur hors des crans
 * retombe sur le défaut. Le navigateur l'envoie, et une requête fabriquée
 * ouvrirait sinon une séance d'une heure par question.
 */
export function rythmeRecevable(demande: Partial<Record<keyof Rythme, unknown>> | undefined): Rythme {
  return {
    tempsDeReponse: estTempsDeReponse(demande?.tempsDeReponse) ? demande.tempsDeReponse : RYTHME_PAR_DEFAUT.tempsDeReponse,
    lecture: estLecture(demande?.lecture) ? demande.lecture : RYTHME_PAR_DEFAUT.lecture,
  };
}

/** Le facteur de lecture d'une séance — 1 pour celles d'avant, qui n'en ont pas. */
export const facteurDeLecture = (lecture: number | null | undefined): number => (estLecture(lecture) ? lecture / 100 : 1);
