/**
 * Le cahier d'un joueur : une ligne par question, dans la marge du projecteur.
 *
 * La scène est centrée sur 1024 pixels, et au-delà de 1440 il reste une bande
 * de chaque côté où seuls des macarons flottaient — « posés dans les marges,
 * parce que la scène est déjà pleine et que la place y est perdue ». Cette
 * place devient la feuille de chacun.
 *
 * CE QU'ELLE APPORTE, ET C'EST UNE SEULE CHOSE : la colonne des mises. Le
 * récapitulatif d'après-partie liste déjà chaque question avec sa justesse et
 * ses points, trente secondes plus tard, sur un écran où l'on a tout son
 * temps. La CERTITUDE ANNONCÉE, elle, n'est nulle part — et dix emojis alignés
 * disent un tempérament d'un coup d'œil.
 *
 * RIEN N'EST ACCUMULÉ. Tout se relit à chaque image depuis `results`, y
 * compris les gommettes, qui rejouent le calcul des macarons question par
 * question. Une pile tenue dans un `useState` ne reculerait pas quand la frise
 * du Banc recule, ne survivrait pas à un rechargement en pleine question 7, et
 * demanderait au Banc un chemin à part — exactement ce que l'en-tête de
 * lib/reveal/macarons.ts existe pour interdire.
 *
 * ET LA FEUILLE ÉCRIT APRÈS, JAMAIS PENDANT. C'est le choix de Pierre : le
 * regard doit rester au milieu. Une ligne ne s'écrit qu'une fois sa question
 * réglée — avant, elle ne porte que son numéro.
 */
import { activeGroup, type RevealShown } from "@/lib/duel/reveal-script";
import type { DuelResultRow } from "@/lib/duel/queries";
import { CONFIDENCE_BY_VALUE } from "@/lib/quiz/confidence";
import { contextesDuProjecteur } from "@/lib/reveal/contexte";
import { type CoteMacaron, macaronsRendus } from "@/lib/reveal/macarons";
import type { MacaronDef } from "@/lib/reveal/reglage";

/**
 * En dessous, rien ne se dessine.
 *
 * Ce n'est PAS le seuil des macarons (1280) : à 1280 la bande fait 128 pixels
 * et à 1366 elle en fait 171 — une feuille qui y tiendrait ne se lirait plus.
 * Le compte des bonnes réponses, lui, est au tableau des scores et vaut à
 * toutes les largeurs : c'est là que va ce qu'un petit écran doit garder.
 */
export const CAHIER_MIN_PX = 1440;

/** La part de la largeur de feuille qu'un macaron vivant a le droit de prendre. */
export const PART_DU_MACARON = 0.34;

/**
 * Le masque de dévoilement d'une question FINIE : il n'y a plus rien à cacher.
 *
 * `contextesDuProjecteur` ne lit que cinq de ces neuf champs, mais les écrire
 * tous est ce qui rend la chose lisible — et solidaire de RevealShown si un
 * champ s'y ajoute.
 */
export const TOUT_DEVOILE: RevealShown = {
  question: true,
  stakeA: true,
  stakeB: true,
  bubbleA: true,
  bubbleB: true,
  answer: true,
  points: true,
  timeline: true,
  chart: true,
};

export interface GommetteDuCahier {
  /** Dérivée, jamais tirée : reculer la frise du Banc la retire. */
  cle: string;
  emoji: string;
  ton: string;
  /** Décalages et inclinaison de l'empilement, en pixels et en degrés. */
  dx: number;
  dy: number;
  rotation: number;
}

export interface LigneDeCahier {
  /** Le numéro affiché, à partir de 1. */
  rang: number;
  /** Faux tant que la question n'est pas réglée : la ligne ne porte que son numéro. */
  ecrite: boolean;
  /** La question que le projecteur est en train de dérouler. */
  enCours: boolean;
  /** L'emoji de la certitude annoncée, ou `null` si le joueur s'est tu. */
  mise: string | null;
  /** `true` juste, `false` faux, `null` muet — et rien tant que la ligne n'est pas écrite. */
  juste: boolean | null;
  gommettes: GommetteDuCahier[];
}

/**
 * Le décalage de chaque gommette d'une grappe.
 *
 * Elles montent vers le haut-gauche en s'écartant du bord : la dernière posée
 * est entière et par-dessus, les précédentes dépassent d'assez pour qu'on lise
 * leur emoji. Tout est déduit du rang — le projecteur se rejoue, se met en
 * pause et revient en arrière, donc rien ici ne peut être tiré au hasard.
 */
export function grappeDeGommettes(combien: number, zonePx: number, diametrePx: number): { dx: number; dy: number; rotation: number }[] {
  const pas = combien > 1 ? Math.min(Math.round(diametrePx * 0.54), Math.floor((zonePx - diametrePx) / (combien - 1))) : 0;
  return Array.from({ length: combien }, (_, rang) => {
    // `-(0)` vaut `-0` en JavaScript, ce qu'un `deepEqual` distingue de zéro et
    // qu'une feuille de style écrit « -0px ». On nie après coup.
    const recul = (combien - 1 - rang) * Math.max(0, pas);
    const monte = (combien - 1 - rang) * 4;
    return {
      dx: recul === 0 ? 0 : -recul,
      dy: monte === 0 ? 0 : -monte,
      rotation: (rang % 2 === 0 ? 1 : -1) * (5 + ((rang * 3) % 7)),
    };
  });
}

export interface FaitsDuCahier {
  /** Tout le duel : les questions à venir ne sont jamais lues. */
  results: readonly DuelResultRow[];
  /** La question que le projecteur déroule. */
  index: number;
  isHost: boolean;
  /** De quel côté est cette feuille. */
  cote: CoteMacaron;
  /** La question en cours est-elle réglée — son décompte passé, et le délai d'écriture écoulé. */
  ligneEnCoursEcrite: boolean;
  /** Le catalogue des macarons du profil en cours. */
  defs: readonly MacaronDef[];
  /** La largeur de la zone des gommettes, et leur diamètre. */
  zonePx: number;
  gommettePx: number;
}

/** Les faits d'UNE question, du point de vue du joueur qui regarde. */
function faitsDeLaQuestion(results: readonly DuelResultRow[], q: number, isHost: boolean) {
  const mien = (r: DuelResultRow) => (isHost ? r.hostCorrect : r.guestCorrect);
  const sien = (r: DuelResultRow) => (isHost ? r.guestCorrect : r.hostCorrect);
  const row = results[q];
  const avant = results[q - 1];
  return {
    correctsMien: results.map(mien),
    correctsSien: results.map(sien),
    index: q,
    justeMien: mien(row),
    justeSien: sien(row),
    certitudeMien: isHost ? row.hostConfidence : row.guestConfidence,
    certitudeSien: isHost ? row.guestConfidence : row.hostConfidence,
    msMien: isHost ? row.hostMs : row.guestMs,
    msSien: isHost ? row.guestMs : row.hostMs,
    avantMien: avant ? (isHost ? avant.hostTotal : avant.guestTotal) : 0,
    avantSien: avant ? (isHost ? avant.guestTotal : avant.hostTotal) : 0,
    apresMien: isHost ? row.hostTotal : row.guestTotal,
    apresSien: isHost ? row.guestTotal : row.hostTotal,
    // Le cahier ne raconte pas le renversement — c'est la courbe qui le fait,
    // et un macaron qui en dépend ne se collerait pas ici.
    changementDeTete: false,
    derniere: q === results.length - 1,
  };
}

/**
 * Les lignes de la feuille, de la première question à la dernière.
 *
 * L'INVARIANT, tenu par un test : ON NE LIT JAMAIS `results[q]` POUR q AU-DELÀ
 * DE LA QUESTION EN COURS. Les lignes d'après ne portent que leur numéro.
 */
export function lignesDuCahier(f: FaitsDuCahier): LigneDeCahier[] {
  const mienne = f.cote === "mien";
  return f.results.map((row, q) => {
    const enCours = q === f.index;
    const ecrite = q < f.index || (enCours && f.ligneEnCoursEcrite);
    if (!ecrite) {
      return { rang: q + 1, ecrite: false, enCours, mise: null, juste: null, gommettes: [] };
    }

    const cote = (a: unknown, b: unknown) => (f.isHost === mienne ? a : b);
    const certitude = cote(row.hostConfidence, row.guestConfidence) as typeof row.hostConfidence;
    const juste = cote(row.hostCorrect, row.guestCorrect) as boolean | null;

    const rendus = macaronsRendus(
      f.defs as MacaronDef[],
      contextesDuProjecteur(faitsDeLaQuestion(f.results, q, f.isHost), TOUT_DEVOILE),
      activeGroup(TOUT_DEVOILE),
    ).filter((m) => m.cote === f.cote);

    const places = grappeDeGommettes(rendus.length, f.zonePx, f.gommettePx);
    return {
      rang: q + 1,
      ecrite: true,
      enCours,
      mise: certitude ? CONFIDENCE_BY_VALUE[certitude].emoji : null,
      juste,
      gommettes: rendus.map((m, rang) => ({
        cle: `${q}:${m.id}:${m.cote}:${m.texte}`,
        emoji: m.emoji,
        ton: m.tone,
        ...places[rang],
      })),
    };
  });
}
