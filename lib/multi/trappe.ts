/**
 * La trappe : la scène qui dit la bonne réponse d'une question de royale, hors
 * React.
 *
 * D'après la maquette « Le Fantôme à la trappe » (octobre 2026), réduite à son
 * cœur et à la trappe « Double battant ». Au moment de dire la bonne réponse,
 * une figure sort de chaque colonne et REJOUE SA SÉLECTION comme elle s'est
 * faite — en courbe et en clics à la souris, en sauts de case en case à la
 * manette (lib/multi/trajet.ts). Puis l'annonce, et les trappes des mauvaises
 * réponses s'ouvrent l'une après l'autre : deux vantaux depuis le milieu.
 * Celles et ceux qui s'y tenaient tombent, et leur cœur se vide dans la
 * colonne. Au vert, les figures sur leur dernière vie soufflent. Enfin une
 * personne qui a eu juste s'avance au milieu et dit le mot de la fin :
 * l'astuce de la question, ou à défaut son information complémentaire.
 *
 * TOUT EST DÉCIDÉ ICI, ET RIEN NE DÉPEND DE L'ÉCRAN. La scène se rejoue sur
 * cinquante écrans qui n'ont pas montré les propositions dans le même ordre :
 * chaque tirage vient d'une graine faite de la question, du tour et du joueur,
 * jamais d'un rang à l'écran. Les places dans une case suivent l'ordre
 * d'arrivée, l'ordre des trappes leur effectif. Le composant
 * (components/royale/trappe-de-royale.tsx) ne fait que peindre `poseA`.
 *
 * LA GÉOMÉTRIE EST MESURÉE, EN PIXELS. La scène se joue sur l'écran même de la
 * question — ses colonnes, sa carte, ses propositions, à leur taille —, et
 * c'est la mise en page qui sait où tout est : le composant mesure les cases,
 * leurs places et les figures des colonnes (`GeometrieDeTrappe`), et le plan
 * en part. Elle se jouait dans une scène à elle, de 16 sur 11, plus petite que
 * la question et dessinée autrement ; Pierre a demandé le 10 octobre 2026 que
 * la réponse ait le même dessin et la même taille que la question.
 *
 * Les mouvements qui ne viennent pas d'une mesure — un bond, une chute, un
 * souffle — se comptent en diamètres de figure : ils restent à l'échelle,
 * qu'il y ait trois figures par case ou trente.
 */

import { DUREE_DE_REVELATION_MS } from "@/lib/multi/royale";
import type { SortDeJoueur } from "@/lib/multi/resolution";
import type { EntreeDeSaisie, PasDeTrajet } from "@/lib/multi/trajet";
import { explicationCourte } from "@/lib/quiz/explication";

/* ---------------------------------------------------------------------------
   LE MOT DE LA FIN
   --------------------------------------------------------------------------- */

export interface MotDeLaFin {
  /** L'information complémentaire — « Le savais-tu ? » —, ou rien. */
  info: string | null;
  /** L'astuce mnémotechnique — « Pour s'en souvenir » —, ou rien. */
  astuce: string | null;
}

/**
 * Ce qu'un avatar dit à la fin : l'information complémentaire, PUIS l'astuce,
 * comme dans la maquette (« Saturne compte 274 lunes… », puis « SATURne est
 * SATURée de lunes »). Les deux quand la question les a : c'est la demande de
 * Pierre du 10 octobre 2026 — l'une dit pourquoi, l'autre fait retenir. Elle
 * ne disait que l'astuce, et l'explication seulement à défaut.
 *
 * L'information perd son adresse de source et se coupe à une longueur qui se
 * lit dans le temps de la scène. Ni l'une ni l'autre : rien à dire.
 */
export function motDeLaFin(question: { mnemonic: string | null; explanation: string | null }): MotDeLaFin | null {
  const astuce = question.mnemonic?.trim() || null;
  const info = explicationCourte(question.explanation).trim() || null;
  return info || astuce ? { info, astuce } : null;
}

/* ---------------------------------------------------------------------------
   LES TEMPS DE LA SCÈNE — en millisecondes depuis son départ
   --------------------------------------------------------------------------- */

/** Les figures s'élèvent de leur colonne. */
export const SORTIE_MS = 600;
/** La question entière, rejouée : le chrono y est ramené, quel qu'il soit. */
export const REJEU_MS = 3_600;
export const FIN_DU_REJEU_MS = SORTIE_MS + REJEU_MS;
/** « Et la bonne réponse est… » */
export const ANNONCE_MS = 1_000;
/** D'une trappe à la suivante. Comprimé quand il y en a beaucoup — voir `planDeTrappe`. */
export const PAS_DE_TRAPPE_MS = 900;
/** La chute par une trappe à double battant (la maquette : 650 ms). */
export const CHUTE_MS = 650;
/** De la dernière trappe au vert. */
export const VERDICT_APRES_MS = 800;
/** Du vert au mot de la fin. */
export const MOT_APRES_MS = 700;
/** Le temps de lire l'information seule, avant que l'astuce ne la rejoigne. */
export const INFO_MS = 4_300;
/** Le temps de lire l'astuce, l'information restant à l'écran. */
export const ASTUCE_MS = 3_400;
/** Un mot seul — l'une sans l'autre — ne se dit pas en moins de temps. */
export const MOT_SEUL_MS = 4_600;
/** Le vol de retour vers la colonne. */
export const RETOUR_MS = 700;

/** Les trappes ne s'étalent jamais sur plus que ça, quel que soit le nombre de propositions. */
const ETENDUE_DES_TRAPPES_MS = 2 * PAS_DE_TRAPPE_MS;
/** La plus longue attente de départ d'une figure, en plus du départ commun. */
const SORTIE_ETALEE_MS = 350;
const ENVOL_MS = 500;
const ETALEMENT_DU_RETOUR_MS = 400;

/* ---------------------------------------------------------------------------
   LE HASARD, TIRÉ D'UNE GRAINE
   --------------------------------------------------------------------------- */

/** FNV-1a sur 32 bits : la même graine sur tous les écrans, pour le même texte. */
function hacher(texte: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Le générateur de la maquette (mulberry32) : des nombres dans [0, 1[. */
function tirage(graine: number): () => number {
  let a = graine | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------------------------------------------------------------------
   LA GÉOMÉTRIE
   --------------------------------------------------------------------------- */

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Une figure posée quelque part, et le diamètre qu'elle y a. */
export interface Ancre extends Point {
  taille: number;
}

/**
 * Ce que l'écran a mesuré, en pixels depuis le coin de la scène.
 *
 * Mesuré et non calculé : la scène est l'écran de la question, et seule la
 * mise en page sait où elle a posé une proposition de deux lignes, ou une
 * colonne de vingt-cinq figures.
 */
export interface GeometrieDeTrappe {
  /**
   * Chaque proposition, dans l'ordre où cet écran les montre : son plancher —
   * là où la foule se tient, et ce qui s'ouvre — et ses places, la première
   * arrivée devant.
   */
  cases: { plancher: Rect; places: Point[] }[];
  /** Le diamètre d'une figure posée sur une case. */
  diametre: number;
  /** La figure de chacun dans sa colonne : d'où elle s'élève, où elle revient. */
  maisons: Record<string, Ancre>;
  /** Où l'orateur se tient pour dire le mot de la fin, et à quelle taille. */
  orateur: Ancre;
}

const centreDe = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/** Le quadrillage qui donne la plus grande case à `capacite` figures dans ce plancher. */
function grilleDeFoule(plancher: Rect, capacite: number): { colonnes: number; rangees: number; cote: number } {
  const c = Math.max(1, Math.trunc(capacite));
  let meilleur = { colonnes: 1, rangees: c, cote: 0 };
  for (let colonnes = 1; colonnes <= c; colonnes++) {
    const rangees = Math.ceil(c / colonnes);
    const cote = Math.min(plancher.w / colonnes, plancher.h / rangees);
    if (cote > meilleur.cote) meilleur = { colonnes, rangees, cote };
  }
  return meilleur;
}

/**
 * Le diamètre des figures sur les cases : le plus grand qui fasse tenir la
 * case la plus pleine dans le plus petit des planchers, sans que deux figures
 * se recouvrent, et jamais plus que `plafond` — trois figures n'ont pas à
 * remplir leur case.
 */
export function diametreDeFoule(planchers: readonly Rect[], capacite: number, plafond: number): number {
  const cotes = planchers.map((r) => grilleDeFoule(r, capacite).cote * 0.9);
  return Math.max(1, Math.min(plafond, ...cotes));
}

/**
 * Les places d'un plancher, rangée par rangée depuis le haut — les premiers
 * arrivés devant —, serrées autour du centre plutôt qu'étalées aux bords.
 */
export function placesDeFoule(plancher: Rect, capacite: number, diametre: number): Point[] {
  const { colonnes, rangees, cote } = grilleDeFoule(plancher, capacite);
  const cellule = Math.max(diametre, Math.min(cote, diametre * 1.18));
  const x0 = plancher.x + (plancher.w - colonnes * cellule) / 2;
  const y0 = plancher.y + (plancher.h - rangees * cellule) / 2;
  return Array.from({ length: Math.max(1, Math.trunc(capacite)) }, (_, k) => ({
    x: x0 + ((k % colonnes) + 0.5) * cellule,
    y: y0 + (Math.floor(k / colonnes) + 0.5) * cellule,
  }));
}

/**
 * Deux cases voisines pour la croix directionnelle : côte à côte sur une même
 * rangée, ou l'une au-dessus de l'autre dans une même colonne, sans case entre
 * elles. Lu sur les cases MESURÉES : deux colonnes sur un écran large, une
 * seule sur un téléphone, et la dernière d'un nombre impair sous la première.
 */
export function casesVoisines(a: number, b: number, cases: readonly Rect[]): boolean {
  if (a === b || !cases[a] || !cases[b]) return false;
  const A = centreDe(cases[a]);
  const B = centreDe(cases[b]);
  const memeRangee = (r: Rect, c: Point) => Math.abs(centreDe(r).y - c.y) < r.h / 2;
  const memeColonne = (r: Rect, c: Point) => Math.abs(centreDe(r).x - c.x) < r.w / 2;
  const entre = (v: number, u: number, w: number) => v > Math.min(u, w) && v < Math.max(u, w);
  if (memeRangee(cases[b], A)) {
    return !cases.some((r, k) => k !== a && k !== b && memeRangee(r, A) && entre(centreDe(r).x, A.x, B.x));
  }
  if (memeColonne(cases[b], A)) {
    return !cases.some((r, k) => k !== a && k !== b && memeColonne(r, A) && entre(centreDe(r).y, A.y, B.y));
  }
  return false;
}

/** Le plus court chemin de case voisine en case voisine, `a` exclu, `b` compris. */
function cheminDeCases(a: number, b: number, cases: readonly Rect[], hasard: () => number): number[] {
  if (a === b) return [];
  const n = cases.length;
  const precedent = new Map<number, number>([[a, -1]]);
  const file = [a];
  while (file.length > 0) {
    const ici = file.shift()!;
    if (ici === b) break;
    // L'ordre des voisines est tiré : deux chemins aussi courts se valent.
    const voisines = Array.from({ length: n }, (_, k) => k).filter((k) => casesVoisines(ici, k, cases) && !precedent.has(k));
    voisines.sort(() => hasard() - 0.5);
    for (const v of voisines) {
      precedent.set(v, ici);
      file.push(v);
    }
  }
  if (!precedent.has(b)) return [b];
  const chemin: number[] = [];
  for (let k = b; k !== a; k = precedent.get(k)!) chemin.unshift(k);
  return chemin;
}

/* ---------------------------------------------------------------------------
   LE PLAN
   --------------------------------------------------------------------------- */

export interface EntreeDeTrappe {
  questionId: string;
  tour: number;
  /** Les propositions dans l'ordre où CET écran les a montrées. */
  propositions: string[];
  solution: string;
  /** Le chrono de la question résolue : le rejeu y ramène tout trajet. */
  chronoMs: number;
  /** Tout le monde ; seuls ceux d'`ordre` entrent en scène. */
  sorts: SortDeJoueur[];
  /** Ceux qui entraient en jeu sur ce tour, dans l'ordre d'arrivée dans la salle. */
  ordre: string[];
  monUsername: string;
  mot: MotDeLaFin | null;
}

export type CibleDEtape = { quoi: "case"; case: number } | { quoi: "flotte" };

/** Une destination de la figure, atteinte à l'instant `t` après `mv` de mouvement. */
export interface Etape {
  t: number;
  mv: number;
  x: number;
  y: number;
  cible: CibleDEtape;
  /** La courbe du trajet, en part de sa longueur : la souris ne va pas en ligne droite. */
  courbe: number;
  /** Un petit bond plutôt qu'un glissé : la manette, le doigt. */
  bond: boolean;
}

/** Un choix posé sur une case : l'onde du clic, et le compteur de la case qui monte. */
export interface Clic {
  t: number;
  case: number;
}

export interface FigureDeTrappe {
  username: string;
  avatar: string | null;
  moi: boolean;
  /** Ce qui a choisi la dernière case : la boule à anneau doré est une manette. */
  entree: EntreeDeSaisie;
  /** Sa figure dans la colonne : d'où elle s'élève, où elle revient. */
  maison: Ancre;
  /** De quel côté des cases est sa colonne : c'est vers elles qu'elle s'envole. */
  cote: 1 | -1;
  caseFinale: number | null;
  juste: boolean;
  viesAvant: number;
  viesApres: number;
  /** Hors jeu après ce tour. */
  sort: boolean;
  etapes: Etape[];
  clics: Clic[];
  /** Le rang d'arrivée dans sa case. */
  place: number;
  tSortie: number;
  tChute: number | null;
  /** Le vol de retour vers la colonne, pour qui n'est pas tombé. */
  tRetour: number | null;
  /** La tuile se rallume : au retour du vol, ou au retour de la trappe pour qui garde une vie. */
  tRallume: number | null;
  /** Sur sa dernière vie : tremble dès l'annonce, jusqu'au vert ou à la chute. */
  stress: boolean;
  orateur: boolean;
  delai: number;
  phase: number;
  sens: 1 | -1;
}

export interface CaseDeTrappe {
  label: string;
  juste: boolean;
  /** Combien s'y tiennent à la fin du rejeu. */
  effectif: number;
  /** L'ouverture de sa trappe, ou null : la bonne ne s'ouvre pas. */
  ouverture: number | null;
}

export interface Bulle {
  username: string;
  texte: string;
  de: number;
  a: number;
}

export interface TempsDeTrappe {
  annonce: number;
  trappes: number;
  verdict: number;
  /** `astuce` : l'instant où l'astuce rejoint l'information — `de` s'il n'y a qu'elle, null sans astuce. */
  mot: { de: number; a: number; astuce: number | null } | null;
  retour: number;
  fin: number;
}

export interface PlanDeTrappe {
  cases: CaseDeTrappe[];
  figures: FigureDeTrappe[];
  temps: TempsDeTrappe;
  mot: MotDeLaFin | null;
  /** La case la plus pleine : c'est elle qui fixe le nombre de places de chaque case. */
  capacite: number;
  /** Le diamètre d'une figure sur les cases, en pixels : l'unité des mouvements. */
  diametre: number;
  geometrie: GeometrieDeTrappe;
  bulles: Bulle[];
  /** En lice avant, et après ce tour. */
  enLiceAvant: number;
  enLiceApres: number;
}

/** Les temps du mot de la fin, à partir de son début : l'information, puis l'astuce. */
function tempsDuMot(mot: MotDeLaFin, de: number): { de: number; a: number; astuce: number | null } {
  const astuce = mot.astuce ? (mot.info ? de + INFO_MS : de) : null;
  const duree = (mot.info ? INFO_MS : 0) + (mot.astuce ? ASTUCE_MS : 0);
  return { de, a: de + Math.max(MOT_SEUL_MS, duree), astuce };
}

const tDuRejeu = (ms: number, chronoMs: number) =>
  SORTIE_MS + Math.max(0, Math.min(1, chronoMs > 0 ? ms / chronoMs : 1)) * REJEU_MS;

/** Ceux qui entrent en scène, dans l'ordre d'arrivée dans la salle. */
const enScene = ({ sorts, ordre }: Pick<EntreeDeTrappe, "sorts" | "ordre">) => {
  const enJeu = new Set(ordre);
  return sorts.filter((s) => enJeu.has(s.username));
};

/**
 * Combien se tiennent sur chaque case à la fin du rejeu, dans l'ordre des
 * propositions. Sans géométrie : l'écran en a besoin AVANT de mesurer, pour
 * réserver à chaque case les places de la plus pleine.
 */
export function effectifsDeTrappe(e: EntreeDeTrappe): number[] {
  const indexDe = new Map(e.propositions.map((p, i) => [p, i]));
  const effectifs = e.propositions.map(() => 0);
  for (const s of enScene({ sorts: e.sorts, ordre: e.ordre })) {
    if (s.choix !== null && indexDe.has(s.choix)) effectifs[indexDe.get(s.choix)!]++;
  }
  return effectifs;
}

/** La case la plus pleine, une au moins : chaque case en réserve autant de places. */
export function capaciteDeTrappe(entree: EntreeDeTrappe): number {
  return Math.max(1, ...effectifsDeTrappe(entree));
}

/**
 * Tout ce que la scène va jouer, décidé d'un coup, sur la géométrie mesurée.
 */
export function planDeTrappe(e: EntreeDeTrappe, g: GeometrieDeTrappe): PlanDeTrappe {
  const n = e.propositions.length;
  const indexDe = new Map(e.propositions.map((p, i) => [p, i]));
  // L'ordre d'arrivée dans la salle : celui des sorts, comme les colonnes de la question.
  const sorts = enScene({ sorts: e.sorts, ordre: e.ordre });
  const D = Math.max(1, g.diametre);
  const planchers = e.propositions.map((_, i) => g.cases[i]?.plancher ?? { x: 0, y: 0, w: D, h: D });
  const centreDesCases = planchers.reduce((somme, r) => somme + r.x + r.w / 2, 0) / Math.max(1, n);

  // Les arrivées dans chaque case, dans l'ordre de leur pose : les places en découlent.
  const caseDe = (s: SortDeJoueur) => (s.choix !== null && indexDe.has(s.choix) ? indexDe.get(s.choix)! : null);
  const poseMs = (s: SortDeJoueur) => s.trajet.at(-1)?.ms ?? Number.POSITIVE_INFINITY;
  const effectifs = Array.from({ length: n }, () => 0);
  const places = new Map<string, number>();
  [...sorts]
    .filter((s) => caseDe(s) !== null)
    .sort((a, b) => poseMs(a) - poseMs(b) || a.username.localeCompare(b.username))
    .forEach((s) => places.set(s.username, effectifs[caseDe(s)!]++));
  const capacite = Math.max(1, ...effectifs);
  const placeDe = (c: number, k: number): Point => {
    const mesurees = g.cases[c]?.places ?? [];
    return mesurees[Math.min(k, mesurees.length - 1)] ?? centreDe(planchers[c]);
  };

  // L'ORDRE DES TRAPPES, LE SUSPENSE. Les cases vides d'abord, ensemble : il
  // n'y a personne à y voir tomber. Puis de la moins à la plus pleine — le
  // piège où la moitié de la salle s'est jetée s'ouvre en dernier. À effectif
  // égal, un tirage sur le libellé, le même sur tous les écrans.
  const annonce = FIN_DU_REJEU_MS + 300;
  const trappes = annonce + ANNONCE_MS + 150;
  const fausses = e.propositions.map((label, i) => ({ label, i })).filter((c) => c.label !== e.solution);
  const vides = fausses.filter((c) => effectifs[c.i] === 0);
  const pleines = fausses
    .filter((c) => effectifs[c.i] > 0)
    .sort((a, b) => effectifs[a.i] - effectifs[b.i] || hacher(`${e.questionId}|${a.label}`) - hacher(`${e.questionId}|${b.label}`));
  const pas = vides.length > 0 ? 1 : 0;
  const crans = pas + pleines.length;
  const pasMs = crans > 1 ? Math.min(PAS_DE_TRAPPE_MS, ETENDUE_DES_TRAPPES_MS / (crans - 1)) : 0;
  const ouvertures = new Map<number, number>();
  for (const c of vides) ouvertures.set(c.i, trappes);
  pleines.forEach((c, k) => ouvertures.set(c.i, trappes + (pas + k) * pasMs));
  const derniere = pleines.length > 0 ? trappes + (pas + pleines.length - 1) * pasMs : trappes;
  const verdict = derniere + VERDICT_APRES_MS;
  const mot = e.mot ? tempsDuMot(e.mot, verdict + MOT_APRES_MS) : null;
  const retour = mot ? mot.a + 150 : verdict + 1_500;

  // L'orateur : une personne qui a eu juste, tirée sur son nom — pas moi tant
  // que d'autres l'ont eue, comme dans la maquette.
  const justes = sorts.filter((s) => caseDe(s) !== null && e.propositions[caseDe(s)!] === e.solution);
  const candidats = justes.filter((s) => s.username !== e.monUsername);
  const orateur = e.mot
    ? ([...candidats].sort(
        (a, b) => hacher(`${e.questionId}|${e.tour}|${a.username}|orateur`) - hacher(`${e.questionId}|${e.tour}|${b.username}|orateur`),
      )[0]?.username ?? null)
    : null;

  const figures: FigureDeTrappe[] = sorts.map((s) => {
    const r = tirage(hacher(`${e.questionId}|${e.tour}|${s.username}`));
    const delai = r();
    const phase = r() * Math.PI * 2;
    const sens: 1 | -1 = r() < 0.5 ? -1 : 1;
    // Introuvable à l'écran — une colonne pas encore posée —, elle part du haut
    // de la scène, au-dessus des cases.
    const maison: Ancre = g.maisons[s.username] ?? { x: centreDesCases, y: -D, taille: D };
    const cote: 1 | -1 = maison.x <= centreDesCases ? 1 : -1;
    const caseFinale = caseDe(s);
    const juste = caseFinale !== null && e.propositions[caseFinale] === e.solution;
    const place = places.get(s.username) ?? 0;
    const tSortie = Math.round(delai * SORTIE_ETALEE_MS);
    const pret = tSortie + ENVOL_MS;

    // Le trajet rejoué : chaque pas enregistré, ramené dans la fenêtre du rejeu.
    const trajet: PasDeTrajet[] = caseFinale === null ? [] : s.trajet.filter((p) => indexDe.has(p.choix));
    const entree: EntreeDeSaisie = trajet.at(-1)?.entree ?? "souris";
    const etapes: Etape[] = [];
    const clics: Clic[] = [];
    const finale = caseFinale !== null ? placeDe(caseFinale, place) : null;
    const pointDans = (c: number) => {
      const a = planchers[c];
      return { x: a.x + (0.15 + r() * 0.7) * a.w, y: a.y + (0.2 + r() * 0.6) * a.h };
    };
    let dernierT = pret;
    let ici: number | null = null;
    const aller = (c: number, t: number, mv: number, bond: boolean, courbe: number, point?: Point) => {
      const tt = Math.max(t, dernierT + mv);
      const p = point ?? pointDans(c);
      etapes.push({ t: tt, mv, x: p.x, y: p.y, cible: { quoi: "case", case: c }, courbe, bond });
      dernierT = tt;
      ici = c;
      return tt;
    };
    trajet.forEach((pasDeTrajet, k) => {
      const c = indexDe.get(pasDeTrajet.choix)!;
      const tCible = tDuRejeu(pasDeTrajet.ms, e.chronoMs);
      const point = k === trajet.length - 1 && finale ? finale : undefined;
      if (pasDeTrajet.entree === "manette" || pasDeTrajet.entree === "clavier") {
        // Le focus naît sur la première proposition, puis une pression par
        // case voisine — au clavier, une tabulation par proposition.
        if (ici === null) aller(0, pret + 150, 320, true, 0, c === 0 ? point : undefined);
        const chemin =
          pasDeTrajet.entree === "manette"
            ? cheminDeCases(ici!, c, planchers, r)
            : Array.from({ length: Math.abs(c - ici!) }, (_, j) => (c > ici! ? ici! + j + 1 : ici! - j - 1));
        chemin.forEach((v, j) => {
          const restant = chemin.length - 1 - j;
          const mv = 240;
          aller(v, tCible - restant * 200, mv, true, 0, v === c ? point : undefined);
        });
        if (chemin.length === 0 && point) etapes[etapes.length - 1] = { ...etapes[etapes.length - 1], x: point.x, y: point.y };
      } else {
        const premier = ici === null;
        const tactile = pasDeTrajet.entree === "tactile";
        aller(c, tCible, tactile ? 260 : premier ? 650 : 420, tactile, tactile ? 0 : (r() - 0.5) * 0.8, point);
      }
      clics.push({ t: dernierT, case: c });
    });
    // Le silence flotte près de sa colonne, puis s'éteint.
    if (caseFinale === null) {
      for (let t = pret + 400 + r() * 500; t < FIN_DU_REJEU_MS - 300; t += 900 + r() * 700) {
        etapes.push({
          t,
          mv: 700,
          x: maison.x + cote * (0.5 + r() * 1) * D,
          y: maison.y - (0.6 + r() * 1) * D,
          cible: { quoi: "flotte" },
          courbe: 0,
          bond: false,
        });
      }
    }

    // La chute : les mauvaises réponses par leur trappe — les vantaux s'ouvrent
    // depuis le milieu, donc celles du milieu partent d'abord ; le silence à la
    // fin du rejeu, sur place.
    let tChute: number | null = null;
    if (caseFinale === null) tChute = FIN_DU_REJEU_MS + 150 + delai * 260;
    else if (!juste) {
      const rect = planchers[caseFinale];
      const u = finale && rect.w > 0 ? (finale.x - rect.x) / rect.w : 0.5;
      tChute = ouvertures.get(caseFinale)! + 160 + Math.min(1, Math.abs(u - 0.5) * 2) * 380 + delai * 60;
    }
    const tRetour = tChute === null ? retour + delai * ETALEMENT_DU_RETOUR_MS : null;
    const sort = s.viesApres <= 0;
    return {
      username: s.username,
      avatar: s.avatar,
      moi: s.username === e.monUsername,
      entree,
      maison,
      cote,
      caseFinale,
      juste,
      viesAvant: s.viesAvant,
      viesApres: s.viesApres,
      sort,
      etapes,
      clics,
      place,
      tSortie,
      tChute: tChute === null ? null : Math.round(tChute),
      tRetour: tRetour === null ? null : Math.round(tRetour),
      tRallume: tRetour !== null ? Math.round(tRetour + RETOUR_MS) : sort ? null : retour,
      stress: s.viesAvant === 1,
      orateur: s.username === orateur,
      delai,
      phase,
      sens,
    };
  });

  // Ce que disent les figures : peu de mots, aux bons moments.
  const bulles: Bulle[] = [];
  const surCase = (i: number) =>
    figures.filter((f) => f.caseFinale === i).sort((a, b) => a.place - b.place);
  const premiere = pleines[0];
  if (premiere) {
    const tombeur = surCase(premiere.i).at(-1);
    if (tombeur?.tChute != null) bulles.push({ username: tombeur.username, texte: "Nooon", de: tombeur.tChute - 250, a: tombeur.tChute + 500 });
  }
  const seconde = pleines[1];
  if (seconde) {
    const condamnee = surCase(seconde.i).find((f) => f.stress);
    if (condamnee?.tChute != null)
      bulles.push({ username: condamnee.username, texte: "Pas ma dernière vie !", de: condamnee.tChute - 650, a: condamnee.tChute + 150 });
  }
  const soulagee = figures.find((f) => f.juste && f.stress && !f.orateur);
  if (soulagee) bulles.push({ username: soulagee.username, texte: "Ouf…", de: verdict + 250, a: verdict + 1_400 });

  const fin = Math.max(
    retour + RETOUR_MS,
    ...figures.map((f) => (f.tRetour !== null ? f.tRetour + RETOUR_MS : 0)),
    ...figures.map((f) => (f.tChute !== null ? f.tChute + CHUTE_MS : 0)),
  );

  return {
    cases: e.propositions.map((label, i) => ({
      label,
      juste: label === e.solution,
      effectif: effectifs[i],
      ouverture: ouvertures.get(i) ?? null,
    })),
    figures,
    temps: { annonce, trappes, verdict, mot, retour, fin: Math.min(fin, DUREE_DE_REVELATION_MS) },
    mot: e.mot,
    capacite,
    diametre: D,
    geometrie: g,
    bulles,
    enLiceAvant: sorts.length,
    enLiceApres: sorts.filter((s) => s.viesApres > 0).length,
  };
}

/* ---------------------------------------------------------------------------
   À L'INSTANT t
   --------------------------------------------------------------------------- */

/** Les cœurs d'une figure à l'instant t : un cœur part quand elle touche le fond. */
export function viesA(f: FigureDeTrappe, t: number): number {
  return f.tChute !== null && t >= f.tChute + CHUTE_MS ? f.viesApres : f.viesAvant;
}

/** La tuile de la colonne : pleine tant que sa figure y est, vide quand elle est sortie, hors jeu quand c'est fini. */
export function tuileA(f: FigureDeTrappe, t: number): "pleine" | "vide" | "hors-jeu" {
  if (t < f.tSortie) return "pleine";
  if (f.tChute !== null && t >= f.tChute + CHUTE_MS && f.sort) return "hors-jeu";
  if (f.tRallume !== null && t >= f.tRallume) return "pleine";
  return "vide";
}

export interface Pose {
  x: number;
  y: number;
  /** L'échelle, par rapport au diamètre des figures sur les cases. */
  s: number;
  /** L'opacité. */
  a: number;
  /** La rotation, en degrés. */
  rot: number;
  /** Éteinte : le silence, qui ne répond plus. */
  eteinte: boolean;
  /** L'onde du dernier clic, de 0 à 1, ou null. */
  onde: number | null;
}

const doux = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const accelere = (p: number) => p * p;

function versLeLong(a: Point, b: Point, p: number, courbe: number): Point {
  const e = doux(p);
  const x = a.x + (b.x - a.x) * e;
  const y = a.y + (b.y - a.y) * e;
  if (courbe === 0) return { x, y };
  // Le pas de côté, perpendiculaire au trajet.
  const decale = Math.sin(Math.PI * p) * courbe;
  return { x: x - (b.y - a.y) * decale, y: y + (b.x - a.x) * decale };
}

/** Où la figure va librement — sortie, trajet, attente —, sans chute ni retour. */
function positionLibre(f: FigureDeTrappe, t: number, plan: PlanDeTrappe): Point & { s: number } {
  const D = plan.diametre;
  const maison = f.maison;
  const echelleMaison = maison.taille / D;
  const envol = { x: maison.x + f.cote * 0.5 * D, y: maison.y - 0.8 * D };
  const pret = f.tSortie + ENVOL_MS;
  if (t < pret) {
    const p = Math.max(0, (t - f.tSortie) / ENVOL_MS);
    const pos = versLeLong(maison, envol, p, 0);
    return { ...pos, s: echelleMaison + (1 - echelleMaison) * doux(p) };
  }
  let depuis: Point = envol;
  for (const e of f.etapes) {
    const t0 = e.t - e.mv;
    if (t < t0) return { ...depuis, s: 1 };
    if (t < e.t) {
      const p = (t - t0) / e.mv;
      const pos = versLeLong(depuis, e, p, e.courbe);
      // Un bond : la figure monte un peu au milieu du saut.
      return { x: pos.x, y: e.bond ? pos.y - Math.sin(Math.PI * p) * 0.5 * D : pos.y, s: 1 };
    }
    depuis = e;
  }
  return { ...depuis, s: 1 };
}

/**
 * Où est la figure à l'instant t, et sous quelle forme. Pur : la scène se
 * redessine depuis n'importe quel instant, et un onglet qui revient d'un gel
 * claque sur la bonne image.
 */
export function poseA(f: FigureDeTrappe, t: number, plan: PlanDeTrappe): Pose {
  const D = plan.diametre;
  const maison = f.maison;
  const echelleMaison = maison.taille / D;
  const cache: Pose = { x: maison.x, y: maison.y, s: echelleMaison, a: 0, rot: 0, eteinte: false, onde: null };
  if (t < f.tSortie) return cache;

  const dernierClic = [...f.clics].reverse().find((c) => c.t <= t);
  const onde = dernierClic && t - dernierClic.t < 420 ? (t - dernierClic.t) / 420 : null;
  const eteinte = f.caseFinale === null && t >= FIN_DU_REJEU_MS;

  // La chute.
  if (f.tChute !== null && t >= f.tChute) {
    const p = Math.min(1, (t - f.tChute) / CHUTE_MS);
    if (p >= 1) return { ...cache, eteinte };
    const depart = positionLibre(f, f.tChute, plan);
    const ep = accelere(p);
    if (f.caseFinale === null) {
      return { x: depart.x, y: depart.y + 1.5 * D * ep, s: 1 - 0.5 * ep, a: 1 - p, rot: 0, eteinte, onde: null };
    }
    const rect = plan.geometrie.cases[f.caseFinale]?.plancher;
    const centre = rect ? rect.x + rect.w / 2 : depart.x;
    return {
      x: depart.x + (centre - depart.x) * 0.55 * ep,
      y: depart.y + 0.35 * D * ep,
      s: 1 - 0.94 * ep,
      a: 1 - 0.9 * p,
      rot: p * 3 * f.sens * (180 / Math.PI),
      eteinte,
      onde: null,
    };
  }

  const tribune = plan.geometrie.orateur;
  const echelleTribune = tribune.taille / D;

  // Le retour vers la colonne.
  if (f.tRetour !== null && t >= f.tRetour) {
    const p = (t - f.tRetour) / RETOUR_MS;
    if (p >= 1) return cache;
    const depart = f.orateur ? { x: tribune.x, y: tribune.y, s: echelleTribune } : positionLibre(f, f.tRetour, plan);
    const pos = versLeLong(depart, maison, p, 0.15 * f.sens);
    return { ...pos, s: depart.s + (echelleMaison - depart.s) * doux(p), a: 1, rot: 0, eteinte: false, onde: null };
  }

  const ici = positionLibre(f, t, plan);
  let { x, y } = ici;
  let s = ici.s;

  // L'orateur va à sa place, dans la carte du mot de la fin, grandit, et parle.
  if (f.orateur && plan.temps.mot && t >= plan.temps.mot.de - 600) {
    const p = Math.min(1, (t - (plan.temps.mot.de - 600)) / 600);
    const pos = versLeLong(ici, tribune, p, 0);
    return { ...pos, s: 1 + (echelleTribune - 1) * doux(p), a: 1, rot: 0, eteinte: false, onde: null };
  }

  // La peur : dernière vie, de l'annonce au vert — ou à la chute.
  if (f.stress && t >= plan.temps.annonce && t < plan.temps.verdict) x += 0.06 * D * Math.sin(t / 22 + f.phase);
  // Le saut de joie, au vert.
  if (f.juste) {
    const saut = plan.temps.verdict + f.delai * 160;
    if (t >= saut && t < saut + 420) y -= 0.6 * D * Math.sin((Math.PI * (t - saut)) / 420);
  }
  // Une figure posée respire un peu ; celle qui attend sa case aussi.
  y += 0.05 * D * Math.sin(t / 380 + f.phase);
  if (eteinte) s *= 0.92;

  return { x, y, s, a: eteinte ? 0.55 : 1, rot: 0, eteinte, onde };
}

/** Combien se tiennent sur chaque case à l'instant t : le compteur monte et redescend avec les changements d'avis. */
export function comptesA(plan: PlanDeTrappe, t: number): number[] {
  const comptes = plan.cases.map(() => 0);
  for (const f of plan.figures) {
    const clic = [...f.clics].reverse().find((c) => c.t <= t);
    if (clic) comptes[clic.case]++;
  }
  return comptes;
}

/**
 * Ce que MON écran montre de ma propre sélection, rejouée : le survol de la
 * souris ou l'anneau de focus de la manette sur la case visée, puis la case
 * choisie.
 */
export function maSelectionA(plan: PlanDeTrappe, t: number): { survol: number | null; focus: number | null; choisie: number | null } {
  const moi = plan.figures.find((f) => f.moi);
  if (!moi || t >= plan.temps.verdict) return { survol: null, focus: null, choisie: null };
  const choisie = [...moi.clics].reverse().find((c) => c.t <= t)?.case ?? null;
  const enRoute = moi.etapes.find((e) => e.cible.quoi === "case" && t >= e.t - e.mv && t < e.t);
  const atteinte = [...moi.etapes].reverse().find((e) => e.cible.quoi === "case" && e.t <= t);
  const manette = moi.entree === "manette" || moi.entree === "clavier";
  const visee = enRoute?.cible.quoi === "case" ? enRoute.cible.case : null;
  if (manette) {
    const focus = atteinte?.cible.quoi === "case" ? atteinte.cible.case : null;
    return { survol: null, focus, choisie };
  }
  return { survol: visee, focus: null, choisie };
}
