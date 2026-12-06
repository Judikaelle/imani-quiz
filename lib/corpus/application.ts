import { type AstuceRendue, conseilDe, LONGUEUR_MAX_ASTUCE, LONGUEUR_MAX_INFORMATION } from "./lots";

/**
 * Faire passer un lot d'astuces dans la base de questions : ce qui part, et ce
 * qui attend.
 *
 * Un lot rendu n'est pas un lot juste. Les agents qui l'écrivent signalent ce
 * qu'ils ne tranchent pas seuls — `pourPierre`, une réserve de pertinence ;
 * `aVerifier`, un fait qu'ils n'ont pas pu confirmer —, et c'est la condition
 * posée par Pierre pour que ce travail se fasse avec eux. Une entrée signalée
 * ne part donc que tranchée par une personne, dans Debug › Astuces ; une
 * entrée sans signalement part telle quelle, sauf si quelqu'un l'a écartée.
 *
 * Ce module ne parle à aucune base : l'écran et le script d'application
 * (scripts/appliquer-astuces.ts) le partagent, et il se teste seul.
 */

export const DECISIONS = ["gardee", "corrigee", "ecartee"] as const;
export type Decision = (typeof DECISIONS)[number];

export const DECISION_LABELS: Record<Decision, string> = { gardee: "gardée", corrigee: "corrigée", ecartee: "écartée" };

/** Le sort d'une entrée, tel que la base de jeu le garde (`astuce_de_lot`). */
export interface Sort {
  /** Nulle tant que personne n'a tranché. */
  decision: Decision | null;
  /** Ce que la correction a écrit — lu seulement quand la décision est « corrigée ». */
  astuce: string | null;
  information: string | null;
  appliqueeLe: Date | null;
}

/** Une entrée qu'une personne doit trancher avant qu'elle parte. */
export function aTrancher(e: Pick<AstuceRendue, "pourPierre" | "aVerifier">): boolean {
  return Boolean(e.pourPierre?.trim() || e.aVerifier?.trim());
}

/** Ce qu'une entrée demande d'écrire — `null` pour un champ qu'on laisse. */
export interface Cible {
  /** Nulle : la question n'aura pas d'astuce, et une astuce trop longue s'efface. */
  astuce: string | null;
  /** Nulle : l'explication de la base reste. */
  information: string | null;
}

export type Retenue = { retenue: "deja" | "ecartee" | "a-trancher"; pourquoi: string };

/**
 * Ce qu'une entrée du lot écrirait, selon son sort — ou pourquoi elle attend.
 */
export function cibleDe(entree: AstuceRendue, sort: Sort | undefined): Cible | Retenue {
  if (sort?.appliqueeLe) return { retenue: "deja", pourquoi: "déjà appliquée" };
  if (sort?.decision === "ecartee") return { retenue: "ecartee", pourquoi: "écartée à la relecture" };
  if (sort?.decision === "corrigee") {
    return { astuce: sort.astuce?.trim() || null, information: sort.information?.trim() || null };
  }
  if (!sort?.decision && aTrancher(entree)) return { retenue: "a-trancher", pourquoi: "signalée, pas encore tranchée" };
  return { astuce: entree.astuce.trim() || null, information: entree.information?.trim() || null };
}

/**
 * L'anglais à écrire avec le français — `null` quand personne ne l'a écrit.
 *
 * Il n'est connu que du français qu'il traduit : celui que l'avis conseille.
 * Une correction retouchée à la main, ou une entrée sans avis, n'en a pas ;
 * le script le dit, et l'anglais reste ce qu'il était.
 */
export function cibleAnglaiseDe(entree: AstuceRendue, cible: Cible): Cible | null {
  const conseil = conseilDe(entree);
  const en = entree.avis?.anglais;
  if (!conseil || !en) return null;
  if (!pareil(cible.astuce, conseil.astuce)) return null;
  if (cible.information && !pareil(cible.information, conseil.information)) return null;
  return { astuce: cible.astuce ? (en.astuce?.trim() ?? null) : null, information: cible.information ? (en.information?.trim() ?? null) : null };
}

/**
 * Où commence la source d'une explication : la dernière mention « Source : »
 * ou « Sources : », jusqu'à la fin.
 *
 * Elle s'écrit de deux façons dans le corpus, à parts presque égales : après
 * une ligne vide, ou à la suite de la dernière phrase (« … en 1937. Source :
 * https://… »). Les lots ne voyaient que la première : une information
 * réécrite remplaçait l'explication entière, et la source partait avec —
 * 34 fois sur les quatre premiers lots, vu en appliquant le lot 4 sur une
 * copie de la base, le 24 novembre 2026.
 */
function debutDeLaSource(explication: string): number {
  const mentions = [...explication.matchAll(/(\n\s*\n|\s)Sources?\s?:/g)];
  return mentions.length ? mentions[mentions.length - 1].index : -1;
}

/** L'explication sans sa source : ce qu'une information réécrite remplace. */
export function corpsDe(explication: string | null): string {
  const texte = explication ?? "";
  const i = debutDeLaSource(texte);
  return (i === -1 ? texte : texte.slice(0, i)).trim();
}

/** La source qui suit le corps, avec ce qui l'en sépare — vide s'il n'y en a pas. */
export function sourceDe(explication: string | null): string {
  const texte = explication ?? "";
  const i = debutDeLaSource(texte);
  return i === -1 ? "" : texte.slice(i).trimEnd();
}

/** La limite du formulaire de Debug › Corpus : au-delà, la question ne s'y retoucherait plus. */
export const LONGUEUR_MAX_EXPLICATION = 1200;

/** Ce qu'une question est, au moment où on la lit. */
export interface EtatDAstuce {
  mnemonic: string | null;
  explanation: string | null;
}

export type Plan =
  | { ecrire: Partial<EtatDAstuce> }
  | { conflit: string };

const pareil = (a: string | null | undefined, b: string | null | undefined) => (a ?? "").trim() === (b ?? "").trim();

/**
 * Ce qu'il faut écrire pour passer de `actuel` à la cible, sans écraser une
 * retouche faite depuis l'export dont le lot est tiré.
 *
 * Le lot a été écrit sur l'export du 10 novembre 2026. Une question retouchée
 * depuis — une astuce ajoutée dans Debug › Corpus, une explication corrigée —
 * ne se réécrit pas en silence : c'est un conflit, que le script dit et
 * laisse.
 */
export function planDe(cible: Cible, actuel: EtatDAstuce, exporte: EtatDAstuce): Plan {
  const ecrire: Partial<EtatDAstuce> = {};

  if (!pareil(cible.astuce, actuel.mnemonic)) {
    if (!pareil(actuel.mnemonic, exporte.mnemonic)) return { conflit: "l'astuce a changé dans la base depuis l'export" };
    if (cible.astuce && cible.astuce.length > LONGUEUR_MAX_ASTUCE) {
      return { conflit: `astuce de ${cible.astuce.length} caractères, ${LONGUEUR_MAX_ASTUCE} au plus` };
    }
    ecrire.mnemonic = cible.astuce;
  }

  // Une information réécrite qui recopie la source ne la doublera pas : seule
  // celle de la base, à jour, la suit.
  const information = cible.information ? corpsDe(cible.information) : null;
  if (information && information !== corpsDe(actuel.explanation)) {
    if (corpsDe(actuel.explanation) !== corpsDe(exporte.explanation)) {
      return { conflit: "l'explication a changé dans la base depuis l'export" };
    }
    if (information.length > LONGUEUR_MAX_INFORMATION) {
      return { conflit: `information de ${information.length} caractères, ${LONGUEUR_MAX_INFORMATION} au plus` };
    }
    const nouvelle = information + sourceDe(actuel.explanation);
    if (nouvelle.length > LONGUEUR_MAX_EXPLICATION) {
      return { conflit: `explication de ${nouvelle.length} caractères avec sa source, ${LONGUEUR_MAX_EXPLICATION} au plus` };
    }
    ecrire.explanation = nouvelle;
  }

  return { ecrire };
}

/**
 * Ce qu'une relecture propose à la place, quand sa réserve le dit :
 * « Proposée : « … » » ou « Proposée : la laisser vide — … ».
 *
 * La relecture du lot 1 (24 novembre 2026) en a posé 207, chacune avec sa
 * proposition : les recopier à la main dans « Corriger » était l'essentiel
 * du travail. Une proposition peut citer elle-même entre guillemets, et une
 * note entre parenthèses peut la suivre : on prend ce qui se referme au même
 * niveau que le guillemet ouvrant.
 */
export function propositionDe(reserve: string | undefined): { astuce: string } | { vide: true } | null {
  if (!reserve) return null;
  const debut = reserve.indexOf("Proposée");
  if (debut < 0) return null;
  const reste = reserve.slice(debut).replace(/^Proposée\s*:\s*/, "");
  if (/^la laisser vide/i.test(reste)) return { vide: true };
  if (!reste.startsWith("«")) return null;
  let profondeur = 0;
  for (let k = 0; k < reste.length; k++) {
    if (reste[k] === "«") profondeur++;
    else if (reste[k] === "»" && --profondeur === 0) {
      const astuce = reste.slice(1, k).trim();
      return astuce ? { astuce } : null;
    }
  }
  return null;
}

/** Une correction saisie à l'écran, jugée avant d'être gardée. */
export function jugerCorrection(astuce: string, information: string): string[] {
  const erreurs: string[] = [];
  const a = astuce.trim();
  const i = information.trim();
  if (a.length > LONGUEUR_MAX_ASTUCE) erreurs.push(`L'astuce fait ${a.length} caractères, ${LONGUEUR_MAX_ASTUCE} au plus.`);
  if (i.length > LONGUEUR_MAX_INFORMATION) erreurs.push(`L'information fait ${i.length} caractères, ${LONGUEUR_MAX_INFORMATION} au plus.`);
  if (!a && !i) erreurs.push("Rien à écrire : pour ne rien appliquer, écarte l'entrée.");
  return erreurs;
}

/** Les vues de Debug › Astuces. */
export const VUES = ["a-trancher", "tranchees", "toutes"] as const;
export type Vue = (typeof VUES)[number];

/** Signalée, ni tranchée ni appliquée : ce qui bloque le lot. */
export function resteATrancher(entree: AstuceRendue, sort: Sort | undefined): boolean {
  return aTrancher(entree) && !sort?.decision && !sort?.appliqueeLe;
}

/** Les entrées d'un lot qu'une vue montre, dans l'ordre du lot. */
export function entreesDeLaVue<E extends AstuceRendue>(entrees: readonly E[], sorts: Map<string, Sort>, vue: Vue): E[] {
  if (vue === "toutes") return [...entrees];
  if (vue === "tranchees") return entrees.filter((e) => Boolean(sorts.get(e.id)?.decision));
  return entrees.filter((e) => resteATrancher(e, sorts.get(e.id)));
}

/** Où en est un lot : ce qui reste à trancher, ce qui l'a été, ce qui est parti. */
export function bilanDuLot(entrees: readonly AstuceRendue[], sorts: Map<string, Sort>) {
  let aTrancherEncore = 0;
  let tranchees = 0;
  let appliquees = 0;
  for (const e of entrees) {
    const s = sorts.get(e.id);
    if (resteATrancher(e, s)) aTrancherEncore++;
    if (s?.decision) tranchees++;
    if (s?.appliqueeLe) appliquees++;
  }
  return { total: entrees.length, aTrancher: aTrancherEncore, tranchees, appliquees };
}
