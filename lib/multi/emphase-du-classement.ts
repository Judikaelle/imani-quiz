import type { Course } from "@/lib/multi/course-au-classement";

/**
 * L'EMPHASE DU CLASSEMENT (Tony, 30 novembre 2026) : la colonne du
 * classement ne fait pas que se ranger, elle réagit à ce qui s'y passe.
 *
 * Elle ne lit que les événements que la course a déjà relevés
 * (lib/multi/course-au-classement.ts, `courseDe`), à l'instant où les barres
 * les font arriver : RIEN NE S'Y DEVINE, une ligne ne s'allume jamais avant
 * que son croisement ne soit à l'écran.
 *
 * - qui PREND LA TÊTE (ou la reprend) : sa ligne s'allume d'or, un reflet la
 *   balaie, sa couronne grossit en arrivant ;
 * - à ÉGALITÉ EN TÊTE, l'or se partage ;
 * - qui DOUBLE : une lueur verte ; qui EST DOUBLÉ : une lueur rouge, et sa
 *   ligne tremble ;
 * - une ÉGALITÉ : les deux lignes, d'une même lumière blanche.
 *
 * Tout est une fonction du temps de la course : les huit écrans voient la
 * même chose au même moment, comme le reste du projecteur.
 */

/** Ce que dure l'or de la prise de tête. */
export const ECLAT_DE_TETE_MS = 2_200;
/** Ce que dure la lueur d'un dépassement, ou d'une égalité. */
const LUEUR_MS = 1_100;
/** Le reflet qui balaie la ligne de tête. */
const REFLET_MS = 650;
/** Ce que dure le tremblement de qui est doublé. */
const SECOUSSE_MS = 420;

export interface EmphaseDeLigne {
  /** L'or de la tête, de 0 à 1. */
  tete: number;
  /** Le reflet qui balaie la ligne de tête : de -1 à 1, null hors de son passage. */
  reflet: number | null;
  /** L'échelle de la couronne : plus grosse en arrivant, puis 1. */
  couronne: number;
  /** La lueur verte de qui double. */
  monte: number;
  /** La lueur rouge de qui est doublé. */
  recule: number;
  /** La lumière blanche d'une égalité. */
  egal: number;
  /** Le décalage du tremblement, en pixels. */
  secousse: number;
}

/** Une lueur, `d` ms après son événement (jamais avant) : elle monte en 120 ms, puis s'éteint doucement jusqu'à `duree`. */
function lueur(d: number, duree: number): number {
  if (d > duree) return 0;
  if (d < 120) return d / 120;
  return Math.max(0, 1 - ((d - 120) / (duree - 120)) ** 2);
}

export function emphaseDe(course: Course, t: number, u: string): EmphaseDeLigne {
  const e: EmphaseDeLigne = { tete: 0, reflet: null, couronne: 1, monte: 0, recule: 0, egal: 0, secousse: 0 };
  for (const ev of course.evenements) {
    const d = t - ev.t;
    if (d < 0) continue;
    if (ev.type === "tete" && ev.qui === u) {
      e.tete = Math.max(e.tete, lueur(d, ECLAT_DE_TETE_MS));
      if (d <= REFLET_MS) e.reflet = -1 + (2 * d) / REFLET_MS;
      if (d < 600) e.couronne = Math.max(e.couronne, 1 + 0.9 * Math.exp(-d / 160) * Math.abs(Math.cos(d / 70)));
    } else if (ev.type === "egaliteTete" && ev.qui.includes(u)) {
      e.tete = Math.max(e.tete, 0.75 * lueur(d, ECLAT_DE_TETE_MS));
    } else if (ev.type === "depasse") {
      // Qui recule, c'est `sur` — que `qui` monte ou que `sur` descende.
      if (ev.qui === u) e.monte = Math.max(e.monte, lueur(d, LUEUR_MS));
      if (ev.sur === u) {
        e.recule = Math.max(e.recule, lueur(d, LUEUR_MS));
        if (d < SECOUSSE_MS) e.secousse = Math.sin(d / 22) * 5 * (1 - d / SECOUSSE_MS);
      }
    } else if (ev.type === "egalite" && (ev.qui === u || ev.sur === u)) {
      e.egal = Math.max(e.egal, lueur(d, LUEUR_MS));
    }
  }
  return e;
}

/** Ce que dure la lueur d'un grand bond, au reclassement. */
export const BOND_MS = 1_600;

/**
 * Au reclassement, de deux places ou plus : la ligne qui remonte s'allume de
 * vert, celle qui dégringole de rouge. Une place ne se fête pas — la flèche
 * ▲1 suffit, et à huit, il y en a à chaque question.
 */
export function emphaseDuReclassement(bouge: number, d: number): { monte: number; recule: number } {
  if (d < 0 || Math.abs(bouge) < 2) return { monte: 0, recule: 0 };
  const l = lueur(d, BOND_MS);
  return bouge > 0 ? { monte: l, recule: 0 } : { monte: 0, recule: l };
}
