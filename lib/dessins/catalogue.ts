/**
 * Le catalogue des dessins des questions : tous les dessins, ce qui les fait
 * vivre, et la question que chacun illustre.
 *
 * Deux familles :
 *
 * - les dix-sept dessins des questions de DÉMO (lib/dessins/dessins.ts),
 *   reliés à leur question par son identifiant (lib/dessins/par-question.ts) ;
 * - les CENT dessins de la maquette « Le truc qui reste » (Tony et Claude,
 *   27 octobre 2026, lib/dessins/lots/), chacun avec sa question écrite pour
 *   lui. CES QUESTIONS NE SONT PAS ENCORE DANS LA BASE DE HYPHE : c'est Pierre
 *   qui les y ajoute (Tricky Quiz n'y écrit pas de questions). En attendant,
 *   un dessin se relie à sa question par son ÉNONCÉ, qui ne change pas en
 *   passant d'une base à l'autre — et il s'affichera dès qu'elle existera.
 */

import { DESSINS as DESSINS_DE_DEMO } from "@/lib/dessins/dessins";
import { LOT_01 } from "@/lib/dessins/lots/lot-01";
import { LOT_02 } from "@/lib/dessins/lots/lot-02";
import { LOT_03 } from "@/lib/dessins/lots/lot-03";
import { LOT_04 } from "@/lib/dessins/lots/lot-04";
import { LOT_05 } from "@/lib/dessins/lots/lot-05";
import { LOT_06 } from "@/lib/dessins/lots/lot-06";
import { LOT_07 } from "@/lib/dessins/lots/lot-07";
import { LOT_08 } from "@/lib/dessins/lots/lot-08";
import { LOT_09 } from "@/lib/dessins/lots/lot-09";
import { LOT_10 } from "@/lib/dessins/lots/lot-10";
import { LOT_11 } from "@/lib/dessins/lots/lot-11";
import { LOT_12 } from "@/lib/dessins/lots/lot-12";
import { LOT_13 } from "@/lib/dessins/lots/lot-13";
import { LOT_14 } from "@/lib/dessins/lots/lot-14";
import { LOT_15 } from "@/lib/dessins/lots/lot-15";
import { LOT_16 } from "@/lib/dessins/lots/lot-16";
import { LOT_17 } from "@/lib/dessins/lots/lot-17";
import { LOT_18 } from "@/lib/dessins/lots/lot-18";
import { LOT_19 } from "@/lib/dessins/lots/lot-19";
import { LOT_20 } from "@/lib/dessins/lots/lot-20";
import { LOT_21 } from "@/lib/dessins/lots/lot-21";
import { LOT_22 } from "@/lib/dessins/lots/lot-22";
import { LOT_23 } from "@/lib/dessins/lots/lot-23";
import { LOT_24 } from "@/lib/dessins/lots/lot-24";
import { LOT_25 } from "@/lib/dessins/lots/lot-25";
import { LOT_26 } from "@/lib/dessins/lots/lot-26";
import { LOT_27 } from "@/lib/dessins/lots/lot-27";
import { LOT_28 } from "@/lib/dessins/lots/lot-28";
import { LOT_29 } from "@/lib/dessins/lots/lot-29";
import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import { respiration, VIES_DE_DEMO, VIES_TEXTE_DE_DEMO } from "@/lib/dessins/vies-de-demo";

/** Une question écrite pour son dessin. */
export interface QuestionDessinee {
  /** Le nom du dessin, unique dans tout le catalogue. */
  dessin: string;
  /** L'étiquette de sa vignette, dans la maquette. */
  court: string;
  question: string;
  choix: string[];
  bonne: string;
  /** L'information : deux phrases au plus. */
  info: string;
  /** Ce que l'étiquette montre en grand : « HEXA = 6 », ou un seul morceau. */
  cle: string[];
  /** L'astuce, son crochet entre crochets : « [HEXA] veut dire six… ». */
  phrase: string;
  /** Ce qui reste à vérifier sur une source avant d'entrer dans la base. */
  aVerifier?: string;
}

export interface LotDeDessins {
  DESSINS: Record<string, Dessin>;
  VIES: Record<string, Vie>;
  VIES_TEXTE: Record<string, VieDeTexte>;
  QUESTIONS: QuestionDessinee[];
}

/** Les lots de la maquette, chacun avec ses questions écrites pour lui. */
export const LOTS_DE_LA_MAQUETTE: readonly LotDeDessins[] = [LOT_01, LOT_02, LOT_03, LOT_04];

/** Tous les lots, dont ceux du corpus, reliés par identifiant (lib/dessins/corpus.ts). */
export const LOTS: readonly LotDeDessins[] = [...LOTS_DE_LA_MAQUETTE, LOT_05, LOT_06, LOT_07, LOT_08, LOT_09, LOT_10, LOT_11, LOT_12, LOT_13, LOT_14, LOT_15, LOT_16, LOT_17, LOT_18, LOT_19, LOT_20, LOT_21, LOT_22, LOT_23, LOT_24, LOT_25, LOT_26, LOT_27, LOT_28, LOT_29];

export const TOUS_LES_DESSINS: Readonly<Record<string, Dessin>> = Object.assign({}, DESSINS_DE_DEMO, ...LOTS.map((l) => l.DESSINS));
const VIES: Readonly<Record<string, Vie>> = Object.assign({}, VIES_DE_DEMO, ...LOTS.map((l) => l.VIES));
const VIES_TEXTE: Readonly<Record<string, VieDeTexte>> = Object.assign({}, VIES_TEXTE_DE_DEMO, ...LOTS.map((l) => l.VIES_TEXTE));

/** Les cent questions écrites pour leur dessin, dans l'ordre des lots. */
export const QUESTIONS_DESSINEES: readonly QuestionDessinee[] = LOTS.flatMap((l) => l.QUESTIONS);

export const estUnDessinDuCatalogue = (nom: string) => Object.hasOwn(TOUS_LES_DESSINS, nom);

/** Ce qui fait vivre un dessin posé ; à défaut d'un geste à lui, une respiration. */
export const vieDe = (nom: string): Vie => (Object.hasOwn(VIES, nom) ? VIES[nom] : respiration);
export const vieDeTexteDe = (nom: string): VieDeTexte | null => (Object.hasOwn(VIES_TEXTE, nom) ? VIES_TEXTE[nom] : null);

/**
 * Un énoncé tel qu'on le compare : sans casse, sans accents, sans ponctuation
 * ni espaces en trop. Une apostrophe courbe ou droite, une espace insécable
 * avant « ? » ne doivent pas séparer une question de son dessin.
 */
export function enonceNormalise(enonce: string): string {
  return enonce
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const PAR_ENONCE = new Map(QUESTIONS_DESSINEES.map((q) => [enonceNormalise(q.question), q]));

/** La question dessinée qui a cet énoncé, ou rien. */
export function questionDessineeDe(enonce: string | null | undefined): QuestionDessinee | null {
  return enonce ? (PAR_ENONCE.get(enonceNormalise(enonce)) ?? null) : null;
}

/**
 * La clé de l'étiquette des questions de démo dessinées dans la maquette —
 * leurs astuces viennent du lot de démo, seule la clé est d'ici.
 */
export const CLE_DES_QUESTIONS_DE_DEMO: Readonly<Record<string, readonly string[]>> = {
  "demo-2": ["HEXA", "6"],
  "demo-6": ["AU", "AUrore"],
  "demo-25": ["BARO", "poids"],
  "demo-5": ["7 8 9"],
  "demo-14": ["4 × 8", "32"],
  "demo-17": ["YEN", "rond"],
  "demo-18": ["106 + 100", "206"],
  "demo-1": ["capitale", "compromis"],
};
