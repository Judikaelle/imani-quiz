/**
 * La trappe : la scène qui dit la bonne réponse d'une question de royale, hors
 * React.
 *
 * D'après la maquette « Le Fantôme à la trappe » (octobre 2026), avec la
 * trappe « Double battant ». Au moment de dire la bonne réponse, une figure
 * sort de chaque colonne et REJOUE SA SÉLECTION comme elle s'est faite — en
 * courbe et en clics à la souris, en sauts de case en case à la manette
 * (lib/multi/trajet.ts). Puis l'annonce, parfois une feinte, et les trappes
 * des mauvaises réponses s'ouvrent l'une après l'autre : deux vantaux depuis
 * le milieu. Celles et ceux qui s'y tenaient tombent, et leur cœur se vide
 * dans la colonne. Parfois, avant la dernière, des condamnées se faufilent
 * dans la bonne case, qui les renvoie au vert : « Pas ta case ! ». Le bilan
 * se colle, puis une personne qui a eu juste s'avance au milieu et dit le mot
 * de la fin — l'information complémentaire, puis l'astuce —, la salle tournée
 * vers elle.
 *
 * Ce que Pierre a demandé le 11 octobre 2026, d'après la maquette : les
 * feintes, la ruée et la bousculade, les yeux qui regardent qui parle, les
 * traînées et les gouttes de sueur, l'étiquette « toi », le ruban du bilan,
 * la pilule de l'annonce, l'en-tête « debout · sortent », la bulle au-dessus
 * de l'orateur au milieu de l'écran assombri, et une question signalée qui
 * garde son « Le savais-tu ? » pour elle.
 *
 * TOUT EST DÉCIDÉ ICI, ET RIEN NE DÉPEND DE L'ÉCRAN. La scène se rejoue sur
 * cinquante écrans qui n'ont pas montré les propositions dans le même ordre :
 * chaque tirage vient d'une graine faite de la question, du tour et du joueur,
 * jamais d'un rang à l'écran. Les places dans une case suivent l'ordre
 * d'arrivée, l'ordre des trappes leur effectif. Le composant
 * (components/royale/trappe-de-royale.tsx) ne fait que peindre.
 *
 * LA GÉOMÉTRIE EST MESURÉE, EN PIXELS. La scène se joue sur l'écran même de la
 * question — ses colonnes, sa carte, ses propositions, à leur taille —, et
 * c'est la mise en page qui sait où tout est : le composant mesure les cases,
 * leurs places et les figures des colonnes (`GeometrieDeTrappe`), et le plan
 * en part.
 *
 * Les mouvements qui ne viennent pas d'une mesure — un bond, une chute, un
 * souffle — se comptent en diamètres de figure : ils restent à l'échelle,
 * qu'il y ait trois figures par case ou trente.
 */

import { dessinDe, dureeDuDessin } from "@/lib/dessins/par-question";
import { figureDe } from "@/lib/figure/figure";
import { DUREE_DE_LA_FEINTE_MS, dureeDeRevelation, type Feinte, feinteDuTour, rueeAuTour } from "@/lib/multi/royale";
import type { SortDeJoueur } from "@/lib/multi/resolution";
import type { EntreeDeSaisie, PasDeTrajet } from "@/lib/multi/trajet";
import { explicationEnPhrases } from "@/lib/quiz/explication";
import { playerName } from "@/lib/duel/display";
import { estBot } from "@/lib/multi/bots";
import { EMOJI_BOT } from "@/lib/emoji/firefox";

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
 * Pierre du 10 octobre 2026 — l'une dit pourquoi, l'autre fait retenir.
 *
 * UNE QUESTION SIGNALÉE GARDE SON « LE SAVAIS-TU ? » POUR ELLE (11 octobre
 * 2026, d'après la maquette) : Hyphe la marque `flagged` quand la réponse ne
 * se retrouve pas dans sa source, et le fait qu'on y lirait est alors le
 * moins sûr de tous. L'astuce, elle, se dit encore.
 *
 * L'information perd son adresse de source et garde ses premières phrases
 * entières, ce qui tient en deux lignes de bulle (`INFO_MAX_CARACTERES`) —
 * jamais une phrase coupée ni de « … » à la fin (Pierre, 27 octobre 2026). Une
 * première phrase trop longue : pas d'information, l'astuce parle seule. Ni
 * l'une ni l'autre : rien à dire.
 */
export function motDeLaFin(question: { mnemonic: string | null; explanation: string | null; factCheck?: string | null }): MotDeLaFin | null {
  const astuce = question.mnemonic?.trim() || null;
  const info =
    question.factCheck === "flagged" ? null : explicationEnPhrases(question.explanation, INFO_MAX_CARACTERES).trim() || null;
  return info || astuce ? { info, astuce } : null;
}

/**
 * Le mot de la fin tel que la scène le montre, et tel qu'on l'entend.
 *
 * LA BULLE SE TAIT QUAND L'INFORMATION NE TIENT PAS EN QUATRE LIGNES — deux
 * visées (Pierre, 27 octobre 2026), quatre admises depuis l'audit
 * d'accessibilité du 20 novembre 2026 : voir `tailleDeLInfo`,
 * lib/multi/bulle-d-info.ts — plutôt que de déborder ou de finir en « … ».
 * L'astuce parle alors seule, ou rien.
 *
 * LE LECTEUR D'ÉCRAN, LUI, LIT TOUJOURS LE MOT ENTIER. Sa copie lisait la
 * bulle, et l'information disparaissait donc aussi pour lui — d'autant plus
 * souvent que l'écran était étroit ou la page zoomée (audit du 20 novembre
 * 2026). Une copie qui ne s'affiche pas n'a aucune raison de dépendre de la
 * largeur de l'écran.
 */
export function motDeLaScene(
  mot: MotDeLaFin | null,
  infoEnTrop: boolean,
): { bulle: MotDeLaFin | null; aLOreille: MotDeLaFin | null } {
  const bulle = !mot || !infoEnTrop ? mot : mot.astuce ? { info: null, astuce: mot.astuce } : null;
  return { bulle, aLOreille: mot };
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
/** Une feinte, quand la question en a une — voir `feinteDuTour`. */
export const FEINTE_MS = DUREE_DE_LA_FEINTE_MS;
/** D'une trappe à la suivante. Comprimé quand il y en a beaucoup — voir `planDeTrappe`. */
export const PAS_DE_TRAPPE_MS = 900;
/** La chute par une trappe à double battant (la maquette : 650 ms). */
export const CHUTE_MS = 650;
/** De la dernière trappe au vert. */
export const VERDICT_APRES_MS = 800;
/** La ruée, avant la dernière trappe — voir `rueeAuTour`. */
export const RUEE_MS = 1_700;
/** Du vert au renvoi des resquilleurs. */
export const EJECTION_APRES_MS = 650;
/** Du vert au bilan : un instant, ou le temps du renvoi quand il y a eu une ruée. */
export const BILAN_APRES_MS = 350;
export const BILAN_APRES_RUEE_MS = 1_500;
/** Du bilan au mot de la fin : le temps de le lire. */
export const MOT_APRES_BILAN_MS = 1_050;
/**
 * La longueur de l'information, en caractères : deux lignes dans la bulle,
 * qui s'élargit jusqu'à 42 rem et resserre son texte s'il le faut (la trappe le
 * mesure, components/royale/trappe-de-royale.tsx). Coupée à 220, elle en
 * prenait cinq, qu'on n'avait pas le temps de lire (Pierre, 14 octobre 2026) ;
 * coupée à 130 avec « … », trois, et une phrase en suspens (27 octobre 2026).
 *
 * Mesuré sur les 3 218 questions vérifiées : à 170, la première phrase tient
 * pour 1 700 d'entre elles, ce qu'elle dit avant son point-virgule pour 352
 * autres. Le reste n'a pas d'information à la trappe.
 */
export const INFO_MAX_CARACTERES = 170;
/*
 * LES TEMPS DU MOT DE LA FIN ONT DOUBLÉ le 14 octobre 2026, à la demande de
 * Pierre : 4 s et 3,2 s ne laissaient pas lire. `DUREE_DE_REVELATION_MS`
 * (royale.ts) a pris les 7,2 s de plus, et le test du budget de la scène
 * (trappe.test.ts) garde que la plus longue y tient encore.
 */
/** Le temps de lire l'information seule, avant que l'astuce ne prenne sa place. */
export const INFO_MS = 8_000;
/** Le temps de lire l'astuce. */
export const ASTUCE_MS = 6_400;
/** Un mot seul — l'une sans l'autre — ne se dit pas en moins de temps. */
export const MOT_SEUL_MS = 9_200;
/** La bulle qui s'agrandit pour accueillir le dessin, avant que le premier point n'éclose. */
export const OUVERTURE_DU_DESSIN_MS = 450;
/** Le vol de retour vers la colonne. */
export const RETOUR_MS = 700;
/**
 * La retombée du ciel (Tony, 14 octobre 2026) : qui est tombé par la trappe
 * retombe aussitôt sur SA case de colonne, et c'est le choc qui lui prend le
 * cœur — sur la dernière vie, il le grise. Un temps de noir, la descente
 * qu'une ombre annonce, l'écrasement, l'éclat au pointillé.
 */
const PAUSE_AVANT_RETOMBEE_MS = 250;
export const RETOMBEE_MS = 550;
/** Les battants qui reviennent, en fin de scène. */
export const FERMETURE_MS = 450;
/** Quand le silence est aspiré hors de sa case, après que la bonne réponse s'est allumée. */
const PUNITION_DU_SILENCE_MS = 50;
/** Le silence aspiré vers le haut, hors de sa case, avant de retomber. */
const ASPIRATION_MS = 250;
/** L'écrasement sur la case, avant que la tuile ne reprenne la figure. */
const REBOND_MS = 320;
/** L'éclat au pointillé, autour de la case. */
export const IMPACT_MS = 700;
/**
 * Sonnée, sur la dernière vie (la variante 5 retenue par Tony le 14 octobre
 * 2026) : les yeux en croix, des étoiles qui tournent, la figure qui vacille,
 * puis le gris qui monte — et la tuile la reprend, hors jeu.
 */
export const SONNEE_MS = 1_600;
/**
 * La vie perdue, montrée en grand (Tony, 14 octobre 2026) : le petit cœur qui
 * se vidait dans la case ne se voyait pas. Au choc, un gros cœur jaillit
 * au-dessus de la case, tremble, se fend et part en grains, avec un « −1 ».
 */
export const PERTE_DE_VIE_MS = 1_400;
/** La part de la sonnée où le gris commence à monter. */
const GRIS_DES = 0.55;

/** Les trappes ne s'étalent jamais sur plus que ça, quel que soit le nombre de propositions. */
const ETENDUE_DES_TRAPPES_MS = 2 * PAS_DE_TRAPPE_MS;
/** La plus longue attente de départ d'une figure, en plus du départ commun. */
const SORTIE_ETALEE_MS = 350;
const ENVOL_MS = 500;
/** Combien une place de la foule peut dépasser la figure, quand la case a de la place. */
const LARGESSE_DE_FOULE = 1.5;
/** Combien avant son premier geste rejoué une figure quitte sa colonne. */
const AVANCE_AU_DEPART_MS = 700;
const ETALEMENT_DU_RETOUR_MS = 300;
/** La part de la dernière case condamnée qui tente sa chance, au plus. */
const PART_DES_RESQUILLEURS = 0.3;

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
  /** Où l'orateur se tient pour dire le mot de la fin — au milieu des propositions —, et à quelle taille. */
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
  return amasDeFoule(plancher, capacite, diametre) ?? grilleEnQuinconce(plancher, capacite, diametre);
}

/**
 * UNE FOULE, PAS UNE CLASSE (Tony, 14 octobre 2026, trois fois). Les places
 * sont tirées au hasard — une graine faite de la case, la même sur tous les
 * écrans — partout dans le plancher, à des écarts inégaux ; une place n'est
 * gardée que si elle ne touche aucune autre. Rien, quand la case est trop
 * pleine pour ça : la grille en quinconce prend le relais.
 */
function amasDeFoule(plancher: Rect, capacite: number, diametre: number): Point[] | null {
  const n = Math.max(1, Math.trunc(capacite));
  const rayon = diametre / 2;
  const x0 = plancher.x + rayon;
  const y0 = plancher.y + rayon;
  const w = plancher.w - diametre;
  const h = plancher.h - diametre;
  if (w < 0 || h < 0) return null;
  const ecart = diametre * 1.04;
  const r = tirage(hacher(`amas|${Math.round(plancher.w)}x${Math.round(plancher.h)}|${n}|${Math.round(diametre)}`));
  // UN ÉCART NATUREL, PAS LE PLUS GRAND : chaque place est tirée parmi
  // trente dans toute la case, en gardant celle dont l'écart à ses voisines
  // est le plus proche de l'écart naturel de cette foule (la case partagée
  // entre tout le monde). Chercher l'écart le plus grand repoussait la foule
  // vers les bords et laissait une bande vide au milieu — deux rangées, encore.
  const naturel = Math.max(ecart, Math.sqrt(((w + diametre) * (h + diametre)) / n) * 0.85);
  const places: Point[] = [];
  for (let k = 0; k < n; k++) {
    let meilleur: Point | null = null;
    let note = Number.POSITIVE_INFINITY;
    let secours: Point | null = null;
    let loin = -1;
    for (let essai = 0; essai < 30; essai++) {
      const p = { x: x0 + r() * w, y: y0 + r() * h };
      const d = places.reduce((m, q) => Math.min(m, Math.hypot(q.x - p.x, q.y - p.y)), Number.POSITIVE_INFINITY);
      if (d > loin) {
        loin = d;
        secours = p;
      }
      if (d >= ecart && Math.abs(Math.min(d, naturel * 3) - naturel) < note) {
        note = Math.abs(Math.min(d, naturel * 3) - naturel);
        meilleur = p;
      }
    }
    const choisie = meilleur ?? (loin >= ecart ? secours : null);
    if (!choisie) return null;
    places.push(choisie);
  }
  // Les premières arrivées au milieu, les dernières sur les bords.
  const cx = plancher.x + plancher.w / 2;
  const cy = plancher.y + plancher.h / 2;
  return places.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
}

function grilleEnQuinconce(plancher: Rect, capacite: number, diametre: number): Point[] {
  const { colonnes, rangees, cote } = grilleDeFoule(plancher, capacite);
  // UNE FOULE, PAS UNE CLASSE. La grille alignait tout le monde en rangées
  // (Tony, 14 octobre 2026) : les rangées sont maintenant en quinconce quand
  // la largeur le permet, la cellule s'élargit quand il y a la place, et
  // chacune se décale au hasard dans sa cellule — jamais au point de toucher
  // sa voisine, puisque le jeu ne dépasse pas ce que la cellule a de plus
  // que la figure.
  const cellule = Math.max(diametre, Math.min(cote, diametre * LARGESSE_DE_FOULE));
  const quinconce = rangees > 1 && (colonnes + 0.5) * cellule <= plancher.w + 0.01;
  const x0 = plancher.x + (plancher.w - (colonnes + (quinconce ? 0.5 : 0)) * cellule) / 2;
  const y0 = plancher.y + (plancher.h - rangees * cellule) / 2;
  const jeu = Math.max(0, (cellule - diametre) / 2 - 0.01);
  const r = tirage(hacher(`places|${Math.round(plancher.w)}x${Math.round(plancher.h)}|${capacite}`));
  return Array.from({ length: Math.max(1, Math.trunc(capacite)) }, (_, k) => {
    const rangee = Math.floor(k / colonnes);
    return {
      x: x0 + ((k % colonnes) + 0.5 + (quinconce && rangee % 2 === 1 ? 0.5 : 0)) * cellule + (r() * 2 - 1) * jeu,
      y: y0 + (rangee + 0.5) * cellule + (r() * 2 - 1) * jeu,
    };
  });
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
  /** L'énoncé : les questions écrites pour leur dessin s'y reconnaissent (lib/dessins/catalogue.ts). */
  enonce?: string | null;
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
  /**
   * Une personne entrée par le code — pas un bot, et pas moi : elle a son halo
   * et son nom au-dessus de sa boule, comme ma figure a « toi » (Pierre,
   * 27 octobre 2026). Au milieu de quarante bots, on ne retrouvait pas ses amis.
   */
  ami: boolean;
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
  /** Le choc sur sa case, retombée du ciel après la trappe : c'est lui qui prend le cœur. */
  tAtterrit: number | null;
  /** La tuile se rallume : au retour du vol, ou au retour de la trappe pour qui garde une vie. */
  tRallume: number | null;
  /** Sur sa dernière vie : transpire, et tremble de l'annonce au vert ou à la chute. */
  stress: boolean;
  orateur: boolean;
  /** S'est faufilée dans la bonne case pendant la ruée, et en sera renvoyée. */
  resquille: boolean;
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
  /** La feinte, quand la question en a une : de la fin de l'annonce au départ des trappes. */
  feinte: { de: number; a: number } | null;
  trappes: number;
  /** La ruée, quand la question en a une : de son départ au renvoi. */
  ruee: { de: number; a: number; ejection: number } | null;
  verdict: number;
  /** Le ruban du bilan se colle. */
  bilan: number;
  /** `astuce` : l'instant où l'astuce prend la place de l'information — `de` s'il n'y a qu'elle, null sans astuce. */
  mot: TempsDuMot | null;
  retour: number;
  fin: number;
}

/**
 * Ce qui s'affiche par-dessus la scène, le temps d'un moment : les étiquettes
 * des feintes et de la ruée, le ruban du bilan. Une liste et non du code
 * d'écran : le composant les pose une fois, et ne fait qu'allumer celles de
 * l'instant.
 */
export interface Moment {
  cle: string;
  genre: "sticker" | "geant" | "geant-fort" | "pub" | "attente" | "piece" | "generique" | "panne";
  texte: string;
  de: number;
  a: number;
  /** Au milieu des propositions, ou sur une case — à cette hauteur de son plancher. */
  ou: "centre" | { case: number; fy: number };
  /** Inclinaison, en degrés. */
  rotation: number;
  fond: "or" | "juste" | "faux" | "encre" | "rose";
}

export interface PlanDeTrappe {
  cases: CaseDeTrappe[];
  figures: FigureDeTrappe[];
  temps: TempsDeTrappe;
  mot: MotDeLaFin | null;
  /** La feinte de cette question, et sa case visée. */
  feinte: { quoi: Feinte; cible: number | null } | null;
  /** La case la plus pleine : c'est elle qui fixe le nombre de places de chaque case. */
  capacite: number;
  /** Le diamètre d'une figure sur les cases, en pixels : l'unité des mouvements. */
  diametre: number;
  geometrie: GeometrieDeTrappe;
  bulles: Bulle[];
  moments: Moment[];
  /** En lice avant, et après ce tour. */
  enLiceAvant: number;
  enLiceApres: number;
  /** Sur la bonne case ; tombées à la trappe ; hors jeu après ce tour. */
  debout: number;
  tombes: number;
  sortent: number;
}

/** Les temps du mot de la fin, à partir de son début : l'information, puis l'astuce à sa place. */
export interface TempsDuMot {
  de: number;
  a: number;
  /**
   * L'instant où l'astuce se dit : à la place de l'information, ou sous le
   * dessin quand il y en a un — `de` s'il n'y a qu'elle, null sans astuce.
   */
  astuce: number | null;
  /**
   * Le dessin, quand la question en a un : la bulle s'agrandit à `de`, le
   * premier point éclôt à `trace`, le dernier à `fin`.
   */
  dessin: { nom: string; de: number; trace: number; fin: number } | null;
}

/**
 * Le temps laissé pour lire le premier message seul, avant que le dessin ne
 * se révèle (Tony, 21 octobre 2026 : une animation pendant la lecture
 * « pollue l'œil »). Trois dixièmes de seconde par mot, entre 2,5 et 7 s.
 */
export function tempsDeLecture(texte: string): number {
  const mots = texte.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(7_000, Math.max(2_500, mots * 300));
}

/**
 * Les temps du mot de la fin, à partir de son début.
 *
 * Sans dessin : l'information, puis l'astuce à sa place.
 *
 * AVEC UN DESSIN, LA BULLE S'AGRANDIT (Tony, 21 octobre 2026, la variante
 * « dans la bulle ») : le premier message — l'information, ou l'astuce
 * quand elle est seule — se lit seul ; puis la bulle s'ouvre, le dessin se
 * révèle élément par élément, et l'astuce arrive dessous, en étiquette. Le
 * mot dure alors toujours `INFO_MS + ASTUCE_MS`, le plus long qu'il dure
 * sans dessin : le budget de la scène n'en est pas changé.
 */
function tempsDuMot(mot: MotDeLaFin, de: number, nom: string | null): TempsDuMot {
  if (!nom) {
    const astuce = mot.astuce ? (mot.info ? de + INFO_MS : de) : null;
    const duree = (mot.info ? INFO_MS : 0) + (mot.astuce ? ASTUCE_MS : 0);
    return { de, a: de + Math.max(MOT_SEUL_MS, duree), astuce, dessin: null };
  }
  const a = de + INFO_MS + ASTUCE_MS;
  const ouvre = de + tempsDeLecture((mot.info ?? mot.astuce)!);
  const trace = ouvre + OUVERTURE_DU_DESSIN_MS;
  const fin = trace + dureeDuDessin(nom);
  // L'astuce seule est le premier message ; avec l'information, elle vient
  // sous le dessin quand il est presque posé — comme dans la maquette.
  const astuce = !mot.astuce ? null : !mot.info ? de : trace + (fin - trace) * 0.85;
  return { de, a, astuce, dessin: { nom, de: ouvre, trace, fin } };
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

/** Un mot pour dire combien, au singulier comme au pluriel. */
const combien = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;

/** L'en-tête de la scène : « 50 en lice », puis, au vert, « 33 debout · 2 sortent ». */
export function enteteA(plan: PlanDeTrappe, t: number): string {
  if (t < plan.temps.verdict) return `${plan.enLiceAvant} en lice`;
  const sortent = plan.sortent === 0 ? "personne ne sort" : combien(plan.sortent, "sort", "sortent");
  return `${plan.debout} debout · ${sortent}`;
}

/** Le ruban du bilan : « 33 debout · 17 à la trappe ». */
function texteDuBilan(debout: number, tombes: number): string {
  if (tombes === 0) return "Tout le monde debout";
  if (debout === 0) return `${tombes} à la trappe`;
  return `${debout} debout · ${tombes} à la trappe`;
}

/**
 * Les étiquettes d'une feinte, d'après la maquette : ce qu'elle montre, quand,
 * et où. `F` est son départ, `fin` celui des trappes.
 */
function momentsDeFeinte(
  feinte: Feinte,
  F: number,
  fin: number,
  cible: number | null,
  bonne: number | null,
): Moment[] {
  const m = (cle: string, genre: Moment["genre"], texte: string, de: number, a: number, ou: Moment["ou"] = "centre", rotation = 0, fond: Moment["fond"] = "encre"): Moment => ({
    cle,
    genre,
    texte,
    de,
    a,
    ou,
    rotation,
    fond,
  });
  const sur = (i: number | null, fy = 0.62): Moment["ou"] => (i === null ? "centre" : { case: i, fy });
  switch (feinte) {
    case "hesite":
      return [
        m("oups", "sticker", "Oups.", F + 450, F + 1_500, sur(bonne), 6, "or"),
        m("pascelle", "sticker", "…pas celle-là.", F + 1_550, fin + 300, sur(bonne), -4, "encre"),
      ];
    case "coupure":
      return [
        m("panne", "panne", "", F + 100, F + 2_400),
        m("plombs", "sticker", "Désolé, les plombs.", F + 2_400, fin + 700, "centre", -3, "or"),
      ];
    case "pub":
      return [
        m("pub", "pub", "Publicité", F + 150, F + 2_350),
        m("reprend", "sticker", "…on reprend.", F + 2_350, fin + 300, "centre", 4, "encre"),
      ];
    case "begaie":
      return [
        ...["3", "2", "2…", "2,5", "1", "0,5", "0,25", "0,1"].map((mot, k) => m(`begaie${k}`, "geant", mot, F + 100 + k * 300, F + 100 + (k + 1) * 300)),
        m("bon", "geant", "Bon.", F + 100 + 8 * 300, fin + 300),
      ];
    case "eternue":
      return [
        m("atch0", "geant", "a…", F + 100, F + 600),
        m("atch1", "geant", "a… a…", F + 600, F + 1_100),
        m("atch2", "geant-fort", "ATCHOUM !", F + 1_100, F + 1_900),
        m("pardon", "sticker", "Pardon.", F + 1_900, fin + 300, "centre", -4, "encre"),
      ];
    case "attente":
      return [
        m("attente", "attente", "Veuillez patienter…", F + 100, F + 2_700),
        m("patience", "sticker", "Merci de votre patience.", F + 2_700, fin + 300, "centre", -3, "encre"),
      ];
    case "pile":
      return [
        m("piece", "piece", "", F + 100, F + 2_400),
        m("face", "sticker", "Face : on fait durer.", F + 2_000, fin + 300, "centre", 4, "or"),
      ];
    case "generique":
      return [
        m("generique", "generique", "", F + 100, F + 2_400),
        m("ilreste", "sticker", "…ah non, il reste la réponse.", F + 2_400, fin + 300, "centre", -3, "encre"),
      ];
  }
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
  const bonne = indexDe.get(e.solution) ?? null;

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
  const fausses = e.propositions.map((label, i) => ({ label, i })).filter((c) => c.label !== e.solution);
  const vides = fausses.filter((c) => effectifs[c.i] === 0);
  const pleines = fausses
    .filter((c) => effectifs[c.i] > 0)
    .sort((a, b) => effectifs[a.i] - effectifs[b.i] || hacher(`${e.questionId}|${a.label}`) - hacher(`${e.questionId}|${b.label}`));

  // LA FEINTE ET LA RUÉE, décidées par le rang de la question : le serveur a
  // réservé leur temps sans connaître les réponses.
  const quelleFeinte = feinteDuTour(e.tour);
  const ruee = rueeAuTour(e.tour);
  const annonce = FIN_DU_REJEU_MS + 300;
  const finAnnonce = annonce + ANNONCE_MS;
  const trappes = finAnnonce + (quelleFeinte ? FEINTE_MS : 0) + 150;
  const pas = vides.length > 0 ? 1 : 0;
  const crans = pas + pleines.length;
  const pasMs = crans > 1 ? Math.min(PAS_DE_TRAPPE_MS, ETENDUE_DES_TRAPPES_MS / (crans - 1)) : 0;
  // La ruée se glisse avant la DERNIÈRE trappe, qui s'ouvre d'autant plus tard.
  const debutRuee = trappes + Math.max(0, crans - 1) * pasMs;
  const ouvertures = new Map<number, number>();
  const ouvertureDuCran = (k: number) => trappes + k * pasMs + (ruee && k === crans - 1 ? RUEE_MS : 0);
  for (const c of vides) ouvertures.set(c.i, ouvertureDuCran(0));
  pleines.forEach((c, k) => ouvertures.set(c.i, ouvertureDuCran(pas + k)));
  const derniere = crans > 0 ? ouvertureDuCran(crans - 1) : trappes + (ruee ? RUEE_MS : 0);
  const verdict = derniere + VERDICT_APRES_MS;
  const ejection = verdict + EJECTION_APRES_MS;
  const bilan = verdict + (ruee ? BILAN_APRES_RUEE_MS : BILAN_APRES_MS);
  const mot = e.mot ? tempsDuMot(e.mot, bilan + MOT_APRES_BILAN_MS, dessinDe(e.questionId, e.enonce)) : null;
  const retour = mot ? mot.a + 150 : bilan + MOT_APRES_BILAN_MS + 1_500;

  // L'orateur : une personne qui a eu juste, tirée sur son nom — de
  // préférence à lunettes, comme dans la maquette —, et pas moi tant que
  // d'autres l'ont eue.
  const justes = sorts.filter((s) => caseDe(s) !== null && e.propositions[caseDe(s)!] === e.solution);
  const candidats = justes.filter((s) => s.username !== e.monUsername);
  const tri = (s: SortDeJoueur) => hacher(`${e.questionId}|${e.tour}|${s.username}|orateur`);
  const aLunettes = (s: SortDeJoueur) => figureDe(s.avatar, s.username).accessoire === "lunettes";
  const orateur = e.mot
    ? ([...candidats].sort((a, b) => Number(aLunettes(b)) - Number(aLunettes(a)) || tri(a) - tri(b))[0]?.username ?? null)
    : null;

  // LES RESQUILLEURS : une part de la dernière case condamnée, jamais moi.
  const caseRuee = ruee && pleines.length > 0 ? pleines[pleines.length - 1].i : null;
  const resquilleurs =
    caseRuee === null || bonne === null
      ? []
      : (() => {
          const sur = sorts.filter((s) => caseDe(s) === caseRuee && s.username !== e.monUsername);
          if (sur.length === 0) return [];
          const nombre = Math.max(1, Math.round(sur.length * PART_DES_RESQUILLEURS));
          return [...sur]
            .sort((a, b) => hacher(`${e.questionId}|${e.tour}|${a.username}|ruee`) - hacher(`${e.questionId}|${e.tour}|${b.username}|ruee`))
            .slice(0, nombre)
            .map((s) => s.username);
        })();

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
    // Le trajet rejoué : chaque pas enregistré, ramené dans la fenêtre du rejeu.
    const trajet: PasDeTrajet[] = caseFinale === null ? [] : s.trajet.filter((p) => indexDe.has(p.choix));
    const entree: EntreeDeSaisie = trajet.at(-1)?.entree ?? "souris";

    // ELLE QUITTE SA COLONNE À SON RYTHME : juste avant son premier geste,
    // rejoué. Tout le monde s'envolait d'un bloc au départ du rejeu, puis
    // attendait en l'air son heure ; le terrain se remplit maintenant comme la
    // question s'est jouée, les rapides d'abord (Tony, 14 octobre 2026). Le
    // silence part avec le premier élan, et flotte près de sa colonne.
    const premierGeste = trajet[0] ? tDuRejeu(trajet[0].ms, e.chronoMs) : null;
    const tSortie = Math.round(Math.max(delai * SORTIE_ETALEE_MS, premierGeste === null ? 0 : premierGeste - ENVOL_MS - AVANCE_AU_DEPART_MS));
    const pret = tSortie + ENVOL_MS;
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
    // Le silence ne joue pas le rejeu : il est puni d'entrée, plus bas.

    // La chute : les mauvaises réponses par leur trappe — les vantaux s'ouvrent
    // depuis le milieu, donc celles du milieu partent d'abord ; le silence à la
    // fin du rejeu, sur place ; les resquilleurs une fois renvoyés.
    const resquille = resquilleurs.includes(s.username);
    let tChute: number | null = null;
    if (caseFinale !== null && resquille && bonne !== null) {
      const k = resquilleurs.indexOf(s.username);
      // La ruée : on se faufile dans la bonne case…
      const dans = planchers[bonne];
      etapes.push({
        t: debutRuee + 250 + k * 160 + 520,
        mv: 520,
        x: dans.x + (0.15 + r() * 0.7) * dans.w,
        y: dans.y + (0.35 + r() * 0.45) * dans.h,
        cible: { quoi: "case", case: bonne },
        courbe: (r() - 0.5) * 0.5,
        bond: false,
      });
      // … et le vert vous renvoie dans votre trou.
      const chez = planchers[caseFinale];
      etapes.push({
        t: ejection + k * 110 + 560,
        mv: 560,
        x: chez.x + (0.3 + r() * 0.4) * chez.w,
        y: chez.y + (0.45 + r() * 0.3) * chez.h,
        cible: { quoi: "case", case: caseFinale },
        courbe: 0.2,
        bond: true,
      });
      tChute = ejection + k * 110 + 620;
    } else if (caseFinale !== null && !juste) {
      const rect = planchers[caseFinale];
      const u = finale && rect.w > 0 ? (finale.x - rect.x) / rect.w : 0.5;
      tChute = ouvertures.get(caseFinale)! + 160 + Math.min(1, Math.abs(u - 0.5) * 2) * 380 + delai * 60;
    }
    const tRetour = tChute === null && caseFinale !== null ? retour + delai * ETALEMENT_DU_RETOUR_MS : null;
    // LE SILENCE EST PUNI QUAND LA BONNE RÉPONSE S'ALLUME (Tony, 14 octobre
    // 2026). Il flottait près de sa colonne pendant tout le rejeu puis tombait
    // avec une trappe, et on ne comprenait pas ce qui lui arrivait. Il reste
    // dans sa case ; au vert, il est aspiré vers le haut, retombe du ciel sur
    // sa case et perd sa vie au choc. Pas avant : rien ne doit tomber tant que
    // la bonne réponse n'est pas dite.
    const tAtterrit =
      caseFinale === null
        ? Math.round(verdict + PUNITION_DU_SILENCE_MS + delai * 150) + ASPIRATION_MS + RETOMBEE_MS
        : tChute === null
          ? null
          : Math.round(tChute) + CHUTE_MS + PAUSE_AVANT_RETOMBEE_MS + RETOMBEE_MS;
    const sort = s.viesApres <= 0;
    return {
      username: s.username,
      avatar: s.avatar,
      moi: s.username === e.monUsername,
      ami: s.username !== e.monUsername && !estBot(s.username),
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
      // Le silence ne sort de sa case que pour être aspiré, juste avant de retomber.
      tSortie: caseFinale === null && tAtterrit !== null ? tAtterrit - RETOMBEE_MS - ASPIRATION_MS : tSortie,
      tChute: tChute === null ? null : Math.round(tChute),
      tRetour: tRetour === null ? null : Math.round(tRetour),
      tAtterrit,
      tRallume: tRetour !== null ? Math.round(tRetour + RETOUR_MS) : sort || tAtterrit === null ? null : tAtterrit + REBOND_MS,
      stress: s.viesAvant === 1,
      orateur: s.username === orateur,
      resquille,
      delai,
      phase,
      sens,
    };
  });

  // LA FEINTE : sa case visée — la première pleine à s'ouvrir.
  const cible = pleines[0]?.i ?? fausses[0]?.i ?? null;
  const feinte = quelleFeinte ? { quoi: quelleFeinte, cible } : null;

  // Ce que disent les figures : peu de mots, aux bons moments.
  const bulles: Bulle[] = [];
  const dire = (f: FigureDeTrappe | undefined, de: number, a: number, texte: string) => {
    if (f) bulles.push({ username: f.username, texte, de, a });
  };
  const surCase = (i: number | null) =>
    i === null ? [] : figures.filter((f) => f.caseFinale === i && !f.resquille).sort((a, b) => a.place - b.place);
  const F = finAnnonce;
  const finFeinte = trappes - 150;
  if (feinte) {
    const visee = surCase(cible);
    const justesIci = surCase(bonne).filter((f) => !f.orateur);
    switch (feinte.quoi) {
      case "hesite":
        dire(justesIci[0], F + 300, F + 1_450, "Non non non");
        dire(justesIci[1], F + 1_650, finFeinte + 200, "Ouf.");
        break;
      case "coupure":
        dire(justesIci[0], F + 500, F + 1_800, "Qui a éteint ?");
        break;
      case "pub":
        dire(visee[0] ?? justesIci[0], F + 900, F + 2_300, "Encore une pub…");
        break;
      case "begaie":
        dire(justesIci[0], F + 1_400, F + 2_500, "Allez !");
        break;
      case "eternue":
        dire(justesIci[1] ?? justesIci[0], F + 1_500, finFeinte + 200, "À tes souhaits !");
        break;
      case "attente":
        dire(justesIci[0], F + 1_100, F + 2_500, "J'adore ce morceau.");
        break;
      case "pile":
        dire(visee[0] ?? justesIci[0], F + 2_100, finFeinte + 150, "Triche !");
        break;
      case "generique":
        dire(justesIci[0], F + 500, F + 1_500, "Déjà ?!");
        dire(visee[0] ?? justesIci[1], F + 1_300, F + 2_300, "Et la réponse ?");
        break;
    }
  }
  const lesResquilleurs = figures.filter((f) => f.resquille);
  if (lesResquilleurs.length > 0) {
    dire(lesResquilleurs[0], debutRuee + 350, debutRuee + 1_450, "pardon… pardon…");
    const gardienne = surCase(bonne).filter((f) => !f.orateur);
    dire(gardienne[2] ?? gardienne[0], debutRuee + 800, debutRuee + 1_700, "Eh, ho !");
    dire(lesResquilleurs[0], ejection, ejection + 700, "Aïe !");
  }
  const premiere = pleines[0];
  if (premiere) {
    const tombeur = surCase(premiere.i).at(-1);
    if (tombeur?.tChute != null) dire(tombeur, tombeur.tChute - 250, tombeur.tChute + 500, "Nooon");
  }
  const seconde = pleines[1];
  if (seconde) {
    const condamnee = surCase(seconde.i).find((f) => f.stress);
    if (condamnee?.tChute != null) dire(condamnee, condamnee.tChute - 650, condamnee.tChute + 150, "Pas ma dernière vie !");
  }
  const soulagee = figures.find((f) => f.juste && f.stress && !f.orateur);
  if (soulagee) dire(soulagee, verdict + 250, verdict + 1_400, "Ouf…");
  bulles.push(...taquineries(e, figures, bulles, { annonce, trappes, bonne }));

  // Les étiquettes par-dessus la scène : la feinte, la ruée, le bilan.
  const debout = effectifs[bonne ?? -1] ?? 0;
  const tombes = sorts.length - debout;
  const sortent = figures.filter((f) => f.sort).length;
  const moments: Moment[] = [];
  if (feinte) moments.push(...momentsDeFeinte(feinte.quoi, F, trappes, cible, bonne));
  if (lesResquilleurs.length > 0 && bonne !== null) {
    moments.push({ cle: "pasta", genre: "sticker", texte: "Pas ta case !", de: ejection, a: ejection + 1_400, ou: { case: bonne, fy: 0.58 }, rotation: 7, fond: "faux" });
  }
  const finDeScene = Math.max(retour + RETOUR_MS, ...figures.map((f) => (f.tRetour !== null ? f.tRetour + RETOUR_MS : 0)));
  // Le ruban se décolle le temps du mot de la fin, qui prend le milieu, puis revient.
  const ruban = (de: number, a: number, cle: string): Moment => ({ cle, genre: "sticker", texte: texteDuBilan(debout, tombes), de, a, ou: "centre", rotation: -4, fond: "or" });
  if (mot) {
    moments.push(ruban(bilan, mot.de, "bilan"));
    moments.push(ruban(mot.a + 200, finDeScene, "bilan-apres"));
  } else moments.push(ruban(bilan, finDeScene, "bilan"));

  const fin = Math.max(
    finDeScene,
    ...figures.map((f) => (f.tAtterrit !== null ? f.tAtterrit + Math.max(PERTE_DE_VIE_MS, f.sort ? SONNEE_MS : IMPACT_MS) : 0)),
  );

  return {
    cases: e.propositions.map((label, i) => ({
      label,
      juste: label === e.solution,
      effectif: effectifs[i],
      ouverture: ouvertures.get(i) ?? null,
    })),
    figures,
    temps: {
      annonce,
      feinte: feinte ? { de: F, a: finFeinte } : null,
      trappes,
      ruee: ruee ? { de: debutRuee, a: debutRuee + RUEE_MS, ejection } : null,
      verdict,
      bilan,
      mot,
      retour,
      fin: Math.min(fin, dureeDeRevelation(e.tour)),
    },
    mot: e.mot,
    feinte,
    capacite,
    diametre: D,
    geometrie: g,
    bulles,
    moments,
    enLiceAvant: sorts.length,
    enLiceApres: sorts.filter((s) => s.viesApres > 0).length,
    debout,
    tombes,
    sortent,
  };
}

/* ---------------------------------------------------------------------------
   LES TAQUINERIES
   --------------------------------------------------------------------------- */

const TAQUINERIES = {
  derniereVie: ["Plus qu'une vie, {nom} !", "Attention {nom}, dernière vie…", "Ne te plante pas, {nom} !", "{nom}, ta dernière vie…"],
  maDerniereVie: ["Attention, plus qu'une vie !", "Ne te plante pas…", "Dernière vie, hein…", "Ça sent le roussi…"],
  hesite: ["Décide-toi, {nom} !", "Alors, c'est laquelle ?", "{nom} change encore d'avis…"],
  seule: ["Personne avec toi, {nom} ?", "Pari risqué, {nom}…"],
  foule: ["On est beaucoup ici…", "Tout le monde a suivi ?", "Ça se bouscule !"],
  tard: ["Juste à temps !", "Ouf, in extremis !"],
  chute: ["Bon voyage, {nom} !", "À plus, {nom} !", "Adieu, {nom} !"],
  chuteDeGroupe: ["Tchao les losers !", "Bon débarras !", "Bye bye la compagnie !", "Hop, tout le monde à la trappe !", "Ciao ciao !"],
} as const;

/** Le nom à l'écran, sans l'emoji des bots : il s'écrit dans une phrase. */
const nomCourt = (username: string) => playerName(username).replace(new RegExp(`^${EMOJI_BOT}\\s*`, "u"), "");

/**
 * Les petites phrases qui réagissent à la question jouée (Tony, 14 octobre
 * 2026) : on chambre qui joue sa dernière vie, on presse qui a changé d'avis
 * trois fois, on s'étonne de qui est seul sur sa case ou de la cohue, on
 * salue qui tombe. Avant les trappes, rien ne trahit la réponse : on chambre
 * le danger, pas l'erreur.
 *
 * Peu de mots : quatre phrases au plus avant les trappes, deux saluts après.
 * Une figure ne parle jamais deux fois en même temps, et les phrases sont
 * tirées sur la question — tous les écrans entendent les mêmes.
 */
function taquineries(
  e: EntreeDeTrappe,
  figures: FigureDeTrappe[],
  dejaDites: readonly Bulle[],
  t: { annonce: number; trappes: number; bonne: number | null },
): Bulle[] {
  const r = tirage(hacher(`${e.questionId}|${e.tour}|taquineries`));
  const dites: Bulle[] = [];
  const occupee = (u: string, de: number, a: number) => [...dejaDites, ...dites].some((b) => b.username === u && de < b.a && a > b.de);
  const choisir = <T>(l: readonly T[]) => l[Math.floor(r() * l.length)];
  const remplir = (modele: string, cible: FigureDeTrappe) => modele.replace("{nom}", nomCourt(cible.username));
  const melanger = <T>(l: readonly T[]) => l.map((x) => ({ x, k: r() })).sort((a, b) => a.k - b.k).map((o) => o.x);
  /** La première de `qui` (dans l'ordre) qui est libre le dit. Jamais ma figure : le jeu ne parle pas à ma place. */
  const parler = (qui: readonly FigureDeTrappe[], de: number, texte: string, duree = 1_300) => {
    const libre = qui.find((f) => !f.moi && !f.orateur && !occupee(f.username, de, de + duree));
    if (!libre) return false;
    dites.push({ username: libre.username, texte, de: Math.round(de), a: Math.round(de + duree) });
    return true;
  };
  // Qui parle à une cible : ses voisines de case d'abord, puis n'importe qui d'autre.
  const voisinesDe = (cible: FigureDeTrappe) => {
    const autres = figures.filter((f) => f !== cible && f.caseFinale !== null);
    return [...melanger(autres.filter((f) => f.caseFinale === cible.caseFinale)), ...melanger(autres.filter((f) => f.caseFinale !== cible.caseFinale))];
  };

  // Avant les trappes : de l'annonce au départ des trappes, des phrases espacées.
  let quand = t.annonce + 150;
  const avant = (qui: readonly FigureDeTrappe[], texte: string) => {
    // Personne de libre maintenant : un peu plus tard, tant que les trappes n'ont pas commencé.
    for (let essai = quand; essai + 1_200 <= t.trappes + 400; essai += 350) {
      if (parler(qui, essai, texte)) {
        quand = essai + 650 + r() * 300;
        return;
      }
    }
  };
  const enDanger = figures.filter((f) => f.stress && f.caseFinale !== null);
  const moi = enDanger.find((f) => f.moi);
  if (moi) avant(voisinesDe(moi), choisir(TAQUINERIES.maDerniereVie));
  for (const f of enDanger.filter((x) => !x.moi).slice(0, 2)) avant(voisinesDe(f), remplir(choisir(TAQUINERIES.derniereVie), f));
  const hesitante = [...figures].filter((f) => f.clics.length >= 3).sort((a, b) => b.clics.length - a.clics.length)[0];
  if (hesitante) avant(voisinesDe(hesitante), remplir(choisir(TAQUINERIES.hesite), hesitante));
  const effectifs = new Map<number, FigureDeTrappe[]>();
  for (const f of figures) if (f.caseFinale !== null) effectifs.set(f.caseFinale, [...(effectifs.get(f.caseFinale) ?? []), f]);
  const seule = [...effectifs.values()].find((l) => l.length === 1 && figures.length >= 4)?.[0];
  if (seule) avant(voisinesDe(seule), remplir(choisir(TAQUINERIES.seule), seule));
  const cohue = [...effectifs.values()].sort((a, b) => b.length - a.length)[0];
  if (cohue && cohue.length >= Math.max(4, figures.length * 0.4)) avant(melanger(cohue), choisir(TAQUINERIES.foule));

  // À la fin du rejeu : qui a choisi à la dernière seconde le dit elle-même.
  const tardive = figures.find((f) => f.clics.length > 0 && f.clics.at(-1)!.t >= FIN_DU_REJEU_MS - 350);
  if (tardive) parler([tardive], tardive.clics.at(-1)!.t + 120, choisir(TAQUINERIES.tard), 1_100);

  // Après : la bonne case salue deux chutes.
  const bonnes = t.bonne === null ? [] : figures.filter((f) => f.caseFinale === t.bonne && !f.orateur);
  const tombees = figures.filter((f) => f.tChute !== null && !f.resquille && f.caseFinale !== null).sort((a, b) => a.tChute! - b.tChute!);
  // Une trappe qui emporte du monde se fait chambrer depuis la bonne case :
  // « Tchao les losers ! » (Tony, 14 octobre 2026) — deux au plus.
  const parTrappe = new Map<number, FigureDeTrappe[]>();
  for (const f of tombees) parTrappe.set(f.caseFinale!, [...(parTrappe.get(f.caseFinale!) ?? []), f]);
  let chambrees = 0;
  for (const groupe of [...parTrappe.values()].filter((l) => l.length >= 2).sort((a, b) => a[0].tChute! - b[0].tChute!)) {
    if (chambrees >= 2) break;
    if (parler(melanger(bonnes), groupe[0].tChute! + 60, choisir(TAQUINERIES.chuteDeGroupe), 1_300)) chambrees++;
  }
  // Espacés : deux saluts dits ensemble se recouvraient à l'écran.
  let apres = 0;
  for (const f of tombees.slice(0, 2)) {
    const de = Math.max(f.tChute! + 120, apres);
    if (parler(melanger(bonnes), de, remplir(choisir(TAQUINERIES.chute), f), 1_200)) apres = de + 1_400;
  }
  return dites;
}

/* ---------------------------------------------------------------------------
   À L'INSTANT t
   --------------------------------------------------------------------------- */

/** Les cœurs d'une figure à l'instant t : un cœur part au choc, quand elle retombe sur sa case. */
export function viesA(f: FigureDeTrappe, t: number): number {
  return f.tAtterrit !== null && t >= f.tAtterrit ? f.viesApres : f.viesAvant;
}

/**
 * Le contour lumineux de MA figure — et de celle d'un ami —, de 0 à 1 : il remplace le cercle blanc
 * pour la retrouver dans la foule (Tony, 14 octobre 2026 — le projecteur
 * essayé avant ne lui plaisait pas). Il s'allume quand elle quitte sa
 * colonne, la suit sur le terrain, s'éteint quand elle tombe, et s'estompe
 * quand elle rentre.
 */
export function contourA(f: FigureDeTrappe, t: number): number {
  if (!(f.moi || f.ami) || t < f.tSortie) return 0;
  if (f.tChute !== null && t >= f.tChute) return 0;
  const allume = Math.min(1, (t - f.tSortie) / 400);
  if (f.tRetour !== null && t >= f.tRetour) return allume * Math.max(0, 1 - (t - f.tRetour) / RETOUR_MS);
  return allume;
}

/** Où en est le cœur qui éclate au-dessus de sa case, de 0 (le choc) à 1 — ou null : pas de vie perdue à cet instant. */
export function perteDeVieA(f: FigureDeTrappe, t: number): number | null {
  if (f.tAtterrit === null) return null;
  const q = t - f.tAtterrit;
  return q >= 0 && q < PERTE_DE_VIE_MS ? q / PERTE_DE_VIE_MS : null;
}

/** La tuile de la colonne : pleine tant que sa figure y est, vide quand elle est sortie, hors jeu quand c'est fini. */
export function tuileA(f: FigureDeTrappe, t: number): "pleine" | "vide" | "hors-jeu" {
  if (t < f.tSortie) return "pleine";
  if (f.tAtterrit !== null && t >= f.tAtterrit + SONNEE_MS && f.sort) return "hors-jeu";
  if (f.tRallume !== null && t >= f.tRallume) return "pleine";
  return "vide";
}

/**
 * Transpire-t-elle ? Sur sa dernière vie, sortie de sa colonne, tant que le
 * vert ne l'a pas sauvée et qu'elle n'est pas tombée — une goutte qui glisse
 * sur la tempe, et recommence.
 */
export function sueurA(f: FigureDeTrappe, t: number, plan: PlanDeTrappe): boolean {
  if (viesA(f, t) !== 1 || t < f.tSortie) return false;
  if (f.juste && t >= plan.temps.verdict) return false;
  if (f.tChute !== null && t >= f.tChute) return false;
  if (f.tRetour !== null && t >= f.tRetour) return false;
  return !(f.orateur && plan.temps.mot && t >= plan.temps.mot.de - 600);
}

/**
 * L'étiquette au-dessus d'une boule — « toi » sur la mienne, son nom sur celle
 * d'un ami : tant qu'elle est sur scène, et pas pendant sa chute.
 */
export function toiA(f: FigureDeTrappe, t: number): boolean {
  if (!(f.moi || f.ami) || t < f.tSortie + 200) return false;
  if (f.tChute !== null && t >= f.tChute + CHUTE_MS * 0.25) return false;
  return f.tRetour === null || t < f.tRetour;
}

/** Ce que montre chaque case à l'instant t : sa trappe, et ce que les feintes et la ruée lui font. */
export interface EtatDeCase {
  ouverte: boolean;
  /** Elle vient de se refermer : les battants reviennent, au retour dans les colonnes. */
  refermee: boolean;
  tremble: boolean;
  verte: boolean;
  clac: boolean;
  hesite: boolean;
  serre: boolean;
}

export function casesA(plan: PlanDeTrappe, t: number): EtatDeCase[] {
  const { trappes, verdict, feinte: tf, ruee, retour } = plan.temps;
  const F = tf?.de ?? 0;
  const quoi = plan.feinte?.quoi;
  return plan.cases.map((c) => {
    const o = c.ouverture;
    const enRuee = ruee !== null && o !== null && t >= ruee.de && t < o;
    return {
      // Les trappes se referment quand les figures regagnent leurs colonnes :
      // l'écran est prêt pour la question suivante (Tony, 14 octobre 2026).
      ouverte: o !== null && t >= o && t < retour,
      refermee: o !== null && t >= retour && t < retour + FERMETURE_MS,
      tremble: !c.juste && o !== null && t < o && (t >= o - 500 || (t >= trappes - 600 && !enRuee) || enRuee),
      verte: c.juste && t >= verdict,
      clac: o !== null && c.effectif > 0 && t >= o + 60 && t < o + 760,
      hesite: quoi === "hesite" && c.juste && t >= F + 200 && t < F + 1_500,
      serre: c.juste && ruee !== null && plan.figures.some((f) => f.resquille) && t >= ruee.de + 300 && t < verdict,
    };
  });
}

/** La scène secouée : l'éternuement. */
export function secousseA(plan: PlanDeTrappe, t: number): boolean {
  const tf = plan.temps.feinte;
  if (!tf || !plan.feinte) return false;
  if (plan.feinte.quoi === "eternue") return t >= tf.de + 1_100 && t < tf.de + 1_450;
  return false;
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
  /** L'ombre sur sa case pendant la retombée, de 0 (en haut) à 1 (au choc). */
  ombre?: number | null;
  /** L'éclat au pointillé du choc, de 0 à 1. */
  impact?: number | null;
  /** Sonnée, sa dernière vie perdue : de 0 (le choc) à 1 (hors jeu). Les yeux en croix et les étoiles. */
  sonnee?: number | null;
  /** Le gris qui monte à la fin de la sonnée, de 0 à 1. */
  gris?: number;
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
  // POSÉE, ELLE DÉAMBULE : deux lentes oscillations, propres à chacune, qui
  // montent en une demi-seconde après l'arrivée. Personne ne reste planté à sa
  // place comme sur une photo de classe ; la bousculade garde l'écart.
  const derniere = f.etapes.at(-1);
  const posee = derniere && derniere.cible.quoi === "case" ? t - derniere.t : 0;
  if (posee <= 0) return { ...depuis, s: 1 };
  const monte = Math.min(1, posee / 600);
  return {
    x: depuis.x + monte * D * 0.32 * Math.sin(t / 1_900 + f.phase * 3),
    y: depuis.y + monte * D * 0.24 * Math.sin(t / 2_700 + f.phase * 5),
    s: 1,
  };
}

/** Son inclinaison une fois posée dans sa case, en degrés : propre à chacune, et qui se balance un peu. */
function inclinaisonA(f: FigureDeTrappe, t: number): number {
  const derniere = f.etapes.at(-1);
  if (!derniere || derniere.cible.quoi !== "case" || t <= derniere.t) return 0;
  const monte = Math.min(1, (t - derniere.t) / 600);
  const propre = (((f.phase * 7_919) % 1) * 2 - 1) * 9;
  return monte * (propre + 3 * Math.sin(t / 1_300 + f.phase * 4));
}

/**
 * Où la figure VEUT être : sa position libre, et ce que la scène lui fait —
 * la foule qui serre les rangs pendant la ruée, qui glisse vers la charnière
 * quand la bonne trappe hésite. C'est la cible du ressort de la bousculade.
 */
function voulue(f: FigureDeTrappe, t: number, plan: PlanDeTrappe): Point & { s: number } {
  const ici = positionLibre(f, t, plan);
  if (f.caseFinale === null || !f.juste || f.resquille) return ici;
  const rect = plan.geometrie.cases[f.caseFinale]?.plancher;
  if (!rect) return ici;
  const tf = plan.temps.feinte;
  if (plan.feinte?.quoi === "hesite" && tf && t >= tf.de + 250 && t < tf.de + 1_500) {
    return { ...ici, y: rect.y + rect.h - plan.diametre * 0.55 };
  }
  const ruee = plan.temps.ruee;
  if (ruee && plan.figures.some((x) => x.resquille) && t >= ruee.de && t < ruee.ejection + 500) {
    const c = centreDe(rect);
    return { ...ici, x: ici.x + (c.x - ici.x) * 0.35, y: ici.y + (c.y + rect.h * 0.12 - ici.y) * 0.35 };
  }
  return ici;
}

/**
 * La peur du moment, pour tous : sa trappe va s'ouvrir, la ruée la menace, la
 * bonne case hésite, la lumière s'éteint, on éternue. La figure tremble un
 * peu.
 */
function panique(f: FigureDeTrappe, t: number, plan: PlanDeTrappe): boolean {
  if (f.caseFinale === null || (f.tChute !== null && t >= f.tChute)) return false;
  const o = plan.cases[f.caseFinale]?.ouverture;
  if (!f.juste && !f.resquille && o != null && t >= o - 500 && t < o) return true;
  const ruee = plan.temps.ruee;
  if (ruee && !f.juste && !f.resquille && o != null && t >= ruee.de && t < o) return true;
  const tf = plan.temps.feinte;
  if (!tf || !plan.feinte) return false;
  const F = tf.de;
  switch (plan.feinte.quoi) {
    case "hesite":
      return f.juste && t >= F + 200 && t < F + 1_500;
    case "coupure":
      return t >= F + 150 && t < F + 2_400;
    case "eternue":
      return t >= F + 1_100 && t < F + 1_700;
    default:
      return false;
  }
}

/** Les petits mouvements par-dessus la position : la joie, la danse, la peur, le souffle. */
function agitation(f: FigureDeTrappe, t: number, plan: PlanDeTrappe): { dx: number; dy: number } {
  const D = plan.diametre;
  let dx = 0;
  let dy = 0;
  // La peur : dernière vie, de l'annonce au vert — ou à la chute.
  if (f.stress && t >= plan.temps.annonce && t < plan.temps.verdict) dx += 0.06 * D * Math.sin(t / 22 + f.phase);
  if (panique(f, t, plan)) {
    dx += Math.sin(t * 0.09 + f.phase * 7) * D * 0.07;
    dy += Math.cos(t * 0.13 + f.phase * 5) * D * 0.05;
  }
  // Le saut de joie, au vert.
  if (f.juste && !f.resquille) {
    const saut = plan.temps.verdict + f.delai * 160;
    if (t >= saut && t < saut + 420) dy -= 0.6 * D * Math.sin((Math.PI * (t - saut)) / 420);
  }
  const tf = plan.temps.feinte;
  if (tf && plan.feinte) {
    const F = tf.de;
    // La musique d'attente : toute la salle se dandine, en rythme.
    if (plan.feinte.quoi === "attente" && f.caseFinale !== null && t >= F + 100 && t < F + 2_700) {
      const b = Math.sin((t - F) * 0.0075);
      dx += b * D * 0.22;
      dy -= Math.abs(b) * D * 0.11;
    }
  }
  // Une figure posée respire un peu ; celle qui attend sa case aussi.
  dy += 0.05 * D * Math.sin(t / 380 + f.phase);
  return { dx, dy };
}

/**
 * Où est la figure à l'instant t, et sous quelle forme. Pur : la scène se
 * redessine depuis n'importe quel instant, et un onglet qui revient d'un gel
 * claque sur la bonne image.
 *
 * `foule` : la bousculade calculée d'avance (`simulerFoule`). Sans elle, les
 * figures vont droit à leur place, ce qui suffit aux tests et au mouvement
 * réduit.
 */
export function poseA(f: FigureDeTrappe, t: number, plan: PlanDeTrappe, foule?: Foule): Pose {
  const D = plan.diametre;
  const maison = f.maison;
  const echelleMaison = maison.taille / D;
  const cache: Pose = { x: maison.x, y: maison.y, s: echelleMaison, a: 0, rot: 0, eteinte: false, onde: null };
  if (t < f.tSortie) return cache;

  const dernierClic = [...f.clics].reverse().find((c) => c.t <= t);
  const onde = dernierClic && t - dernierClic.t < 420 ? (t - dernierClic.t) / 420 : null;
  const eteinte = f.caseFinale === null && t >= FIN_DU_REJEU_MS;
  const libre = (u: number) => {
    const v = voulue(f, u, plan);
    const p = foule ? dansLaFoule(foule, f.username, u) : null;
    return p ? { ...p, s: v.s } : v;
  };

  // La retombée du ciel, sur sa case : l'ombre qui l'annonce, la descente,
  // l'écrasement — et l'éclat, qui dure un peu plus que la figure.
  // Le silence est aspiré vers le haut, hors de l'écran, avant de retomber.
  if (f.caseFinale === null && f.tAtterrit !== null && t < f.tAtterrit - RETOMBEE_MS) {
    if (t < f.tSortie) return cache;
    const u = accelere(Math.min(1, (t - f.tSortie) / ASPIRATION_MS));
    return { ...cache, y: maison.y - u * (maison.y + D), a: 1, s: echelleMaison * (1 - 0.2 * u) };
  }
  if (f.tAtterrit !== null && t >= f.tAtterrit - RETOMBEE_MS) {
    const impact = t >= f.tAtterrit && t < f.tAtterrit + IMPACT_MS ? (t - f.tAtterrit) / IMPACT_MS : null;
    if (t < f.tAtterrit) {
      const p = (t - (f.tAtterrit - RETOMBEE_MS)) / RETOMBEE_MS;
      const haut = -D;
      return { x: maison.x, y: haut + (maison.y - haut) * accelere(p), s: echelleMaison, a: 1, rot: 0, eteinte: false, onde: null, ombre: p };
    }
    const q = t - f.tAtterrit;
    const ecrase = Math.exp(-q / 110) * Math.cos(q / 45);
    const y = maison.y + 0.12 * D * echelleMaison * ecrase;
    const s = echelleMaison * (1 - 0.18 * ecrase);
    if (f.sort) {
      if (q >= SONNEE_MS) return { ...cache, eteinte: true, impact };
      const p = q / SONNEE_MS;
      // Elle vacille, de moins en moins, pendant que le gris monte.
      const vacille = Math.sin(q / 95) * 9 * (1 - p);
      return { x: maison.x, y, s, a: 1, rot: vacille, eteinte: false, onde: null, impact, sonnee: p, gris: Math.max(0, (p - GRIS_DES) / (1 - GRIS_DES)) };
    }
    if (q >= REBOND_MS) return { ...cache, impact };
    return { x: maison.x, y, s, a: 1, rot: 0, eteinte: false, onde: null, impact };
  }

  // La chute.
  if (f.tChute !== null && t >= f.tChute) {
    const p = Math.min(1, (t - f.tChute) / CHUTE_MS);
    if (p >= 1) return { ...cache, eteinte };
    const depart = libre(f.tChute);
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
    const depart = f.orateur ? { x: tribune.x, y: tribune.y, s: echelleTribune } : libre(f.tRetour);
    const pos = versLeLong(depart, maison, p, 0.15 * f.sens);
    return { ...pos, s: depart.s + (echelleMaison - depart.s) * doux(p), a: 1, rot: 0, eteinte: false, onde: null };
  }

  const ici = libre(t);
  let { x, y } = ici;
  let s = ici.s;

  // L'orateur va au milieu, grandit, et parle — immobile : il sautillait, et
  // la bulle au-dessus de lui sautillait avec, ce qui gênait la lecture
  // (Tony, 14 octobre 2026).
  if (f.orateur && plan.temps.mot && t >= plan.temps.mot.de - 600) {
    const p = Math.min(1, (t - (plan.temps.mot.de - 600)) / 600);
    const pos = versLeLong(ici, tribune, p, 0);
    return { x: pos.x, y: pos.y, s: 1 + (echelleTribune - 1) * doux(p), a: 1, rot: 0, eteinte: false, onde: null };
  }

  const { dx, dy } = agitation(f, t, plan);
  x += dx;
  y += dy;
  // Le clic (ou Ⓐ) : la boule s'écrase une fraction de seconde.
  if (dernierClic && t - dernierClic.t < 160) s *= 1 - 0.18 * Math.sin((Math.PI * (t - dernierClic.t)) / 160);
  if (eteinte) s *= 0.92;

  return { x, y, s, a: eteinte ? 0.55 : 1, rot: inclinaisonA(f, t), eteinte, onde };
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

/* ---------------------------------------------------------------------------
   LE REGARD — les yeux suivent ce qui se passe
   --------------------------------------------------------------------------- */

/** Le centre des propositions : là où l'annonce et les feintes se jouent. */
function centreDeLaScene(plan: PlanDeTrappe): Point {
  const cases = plan.geometrie.cases.map((c) => c.plancher);
  if (cases.length === 0) return { x: 0, y: 0 };
  const x0 = Math.min(...cases.map((r) => r.x));
  const x1 = Math.max(...cases.map((r) => r.x + r.w));
  const y0 = Math.min(...cases.map((r) => r.y));
  const y1 = Math.max(...cases.map((r) => r.y + r.h));
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}

/**
 * Où regarde la figure, en direction unitaire : pendant le mot de la fin,
 * vers qui parle — qui parle regarde la salle ; au vert, vers la bonne case ;
 * pendant la ruée, vers ce qui se joue ; pendant l'annonce et les feintes, au
 * milieu ; en courant, devant elle ; sinon, un peu partout.
 */
export function regardA(f: FigureDeTrappe, t: number, plan: PlanDeTrappe, ici: Point, avant: Point): Point {
  const vers = (c: Point) => {
    const dx = c.x - ici.x;
    const dy = c.y - ici.y;
    const d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  };
  if (f.tChute !== null && t >= f.tChute) {
    // En retombant du ciel, elle regarde où elle va atterrir.
    const retombe = f.tAtterrit !== null && t >= f.tAtterrit - RETOMBEE_MS && t < f.tAtterrit;
    return retombe ? { x: 0, y: 1 } : { x: 0, y: -1 };
  }
  const vx = ici.x - avant.x;
  const vy = ici.y - avant.y;
  const vite = Math.hypot(vx, vy);
  if (vite > plan.diametre * 0.08) return { x: vx / vite, y: vy / vite };
  const mot = plan.temps.mot;
  const orateur = plan.figures.find((x) => x.orateur);
  if (mot && orateur && t >= mot.de - 300 && t < mot.a) {
    return f.orateur ? { x: 0, y: 0.3 } : vers(plan.geometrie.orateur);
  }
  const bonne = plan.cases.findIndex((c) => c.juste);
  const centreBonne = bonne >= 0 && plan.geometrie.cases[bonne] ? centreDe(plan.geometrie.cases[bonne].plancher) : centreDeLaScene(plan);
  if (t >= plan.temps.verdict) return f.juste && !f.resquille ? { x: 0, y: 0.3 } : vers(centreBonne);
  const ruee = plan.temps.ruee;
  if (ruee && t >= ruee.de && f.caseFinale !== null && plan.figures.some((x) => x.resquille)) {
    const caseRuee = plan.figures.find((x) => x.resquille)?.caseFinale ?? null;
    const autre = f.juste && caseRuee !== null && plan.geometrie.cases[caseRuee] ? centreDe(plan.geometrie.cases[caseRuee].plancher) : centreBonne;
    return vers(autre);
  }
  const tf = plan.temps.feinte;
  if (tf && plan.feinte && t >= tf.de && t < tf.a) {
    if (plan.feinte.quoi === "hesite") return vers(centreBonne);
    if (plan.feinte.quoi === "generique") return { x: 0, y: -1 };
    if (plan.feinte.quoi === "coupure") return vers(torcheA(plan, t));
    return vers(centreDeLaScene(plan));
  }
  if (t >= plan.temps.annonce && t < plan.temps.trappes) return vers(centreDeLaScene(plan));
  const angle = f.phase * 3 + Math.floor(t / 1_400 + f.phase) * 2.4;
  return { x: Math.cos(angle) * 0.7, y: Math.sin(angle) * 0.5 };
}

/**
 * La lampe torche de la coupure de courant : elle cherche de case en case, et
 * finit sur la case visée.
 */
export function torcheA(plan: PlanDeTrappe, t: number): Point {
  const cases = plan.geometrie.cases.map((c) => centreDe(c.plancher));
  if (cases.length === 0) return { x: 0, y: 0 };
  const cible = plan.feinte?.cible ?? 0;
  const etapes = [cases[0], cases[cases.length - 1], cases[Math.min(2, cases.length - 1)], cases[cible] ?? cases[0]];
  const F = plan.temps.feinte?.de ?? 0;
  const k = (t - F - 300) / 450;
  if (k <= 0) return etapes[0];
  if (k >= etapes.length - 1) return etapes[etapes.length - 1];
  const i = Math.floor(k);
  const p = doux(k - i);
  return { x: etapes[i].x + (etapes[i + 1].x - etapes[i].x) * p, y: etapes[i].y + (etapes[i + 1].y - etapes[i].y) * p };
}

/* ---------------------------------------------------------------------------
   LA BOUSCULADE — une petite simulation, calculée d'avance
   --------------------------------------------------------------------------- */

/**
 * Les positions de chaque figure, image par image, d'un bout à l'autre de la
 * scène : un ressort vers là où elle veut être, des chocs entre figures d'une
 * même case, les murs du plancher, et des coups d'épaule au hasard quand on
 * est serré.
 *
 * CALCULÉE D'AVANCE, À PAS FIXE, DEPUIS LA GRAINE : la scène reste pure — on
 * la redessine depuis n'importe quel instant —, et tous les écrans voient la
 * même cohue, à leur échelle.
 */
export interface Foule {
  /** Le pas, en millisecondes. */
  pasMs: number;
  images: number;
  /** x puis y de chaque figure, image après image. */
  positions: Float32Array;
  rang: Map<string, number>;
}

const PAS_DE_FOULE_MS = 1_000 / 60;

export function simulerFoule(plan: PlanDeTrappe): Foule {
  const n = plan.figures.length;
  const D = plan.diametre;
  const images = Math.ceil(plan.temps.fin / PAS_DE_FOULE_MS) + 2;
  const positions = new Float32Array(images * n * 2);
  const rang = new Map(plan.figures.map((f, i) => [f.username, i]));
  const X = new Float32Array(n);
  const Y = new Float32Array(n);
  const VX = new Float32Array(n);
  const VY = new Float32Array(n);
  const AX = new Float32Array(n);
  const AY = new Float32Array(n);
  const serre = new Uint8Array(n);
  const enCase = new Uint8Array(n);
  const actif = new Uint8Array(n);
  const h = 1 / 60;
  const raideur = 260;
  const amorti = 29;
  const contact = D * 0.96;
  const coup = D / 20;
  const r = tirage(hacher(`${plan.cases.map((c) => c.label).sort().join("|")}|foule`));
  plan.figures.forEach((f, i) => {
    X[i] = f.maison.x;
    Y[i] = f.maison.y;
  });
  const tf = plan.temps.feinte;
  const eternue = plan.feinte?.quoi === "eternue" && tf ? tf.de + 1_100 : null;
  const centre = centreDeLaScene(plan);
  const parCase: number[][] = plan.cases.map(() => []);

  for (let k = 0; k < images; k++) {
    const t = k * PAS_DE_FOULE_MS;
    for (const g of parCase) g.length = 0;
    plan.figures.forEach((f, i) => {
      actif[i] = 0;
      if (f.tChute !== null && t >= f.tChute) return;
      const v = voulue(f, t, plan);
      AX[i] = X[i];
      AY[i] = Y[i];
      VX[i] += (raideur * (v.x - X[i]) - amorti * VX[i]) * h;
      VY[i] += (raideur * (v.y - Y[i]) - amorti * VY[i]) * h;
      X[i] += VX[i] * h;
      Y[i] += VY[i] * h;
      actif[i] = 1;
      // Dans sa case : posée, ou presque arrivée, et pas encore repartie.
      const etape = [...f.etapes].reverse().find((e) => e.t - e.mv * 0.45 <= t);
      const dansSaCase = etape?.cible.quoi === "case" && (f.tRetour === null || t < f.tRetour) && !(f.orateur && plan.temps.mot && t >= plan.temps.mot.de - 600);
      if (dansSaCase && etape.cible.quoi === "case") {
        parCase[etape.cible.case]?.push(i);
        enCase[i] = 1;
      }
    });
    parCase.forEach((g, c) => {
      const m = g.length;
      if (m === 0) return;
      const rect = plan.geometrie.cases[c]?.plancher;
      for (let passe = 0; passe < 4; passe++) {
        for (let a = 0; a < m; a++) {
          const ia = g[a];
          for (let b = a + 1; b < m; b++) {
            const ib = g[b];
            let dx = X[ib] - X[ia];
            let dy = Y[ib] - Y[ia];
            let d2 = dx * dx + dy * dy;
            if (d2 >= contact * contact) continue;
            if (d2 < 1e-6) {
              dx = r() - 0.5;
              dy = r() - 0.5;
              d2 = dx * dx + dy * dy;
            }
            const d = Math.sqrt(d2);
            const o = (contact - d) / 2;
            const nx = dx / d;
            const ny = dy / d;
            X[ia] -= nx * o;
            Y[ia] -= ny * o;
            X[ib] += nx * o;
            Y[ib] += ny * o;
            if (passe === 0) {
              serre[ia] = 1;
              serre[ib] = 1;
            }
          }
        }
        if (rect) {
          const rayon = D / 2;
          for (const i of g) {
            X[i] = Math.max(rect.x + rayon, Math.min(rect.x + rect.w - rayon, X[i]));
            Y[i] = Math.max(rect.y + rayon, Math.min(rect.y + rect.h - rayon, Y[i]));
          }
        }
      }
    });
    for (let i = 0; i < n; i++) {
      if (actif[i]) {
        VX[i] = ((X[i] - AX[i]) / h) * 0.96;
        VY[i] = ((Y[i] - AY[i]) / h) * 0.96;
        // Un coup d'épaule, plus souvent qu'avant, quand on est serré ; et
        // même au large, on piétine un peu — une foule ne tient pas en place
        // (Tony, 14 octobre 2026).
        if (serre[i] && r() < 0.08) {
          const angle = r() * Math.PI * 2;
          const force = (100 + r() * 180) * coup;
          VX[i] += Math.cos(angle) * force;
          VY[i] += Math.sin(angle) * force;
        } else if (enCase[i] && r() < 0.02) {
          const angle = r() * Math.PI * 2;
          const force = (40 + r() * 70) * coup;
          VX[i] += Math.cos(angle) * force;
          VY[i] += Math.sin(angle) * force;
        }
        enCase[i] = 0;
        // L'éternuement souffle toute la salle vers les murs.
        if (eternue !== null && t >= eternue && t < eternue + PAS_DE_FOULE_MS) {
          const dx = X[i] - centre.x;
          const dy = Y[i] - centre.y;
          const d = Math.hypot(dx, dy) || 1;
          VX[i] += (dx / d) * 1_100 * coup;
          VY[i] += (dy / d) * 700 * coup;
        }
      }
      serre[i] = 0;
      positions[(k * n + i) * 2] = X[i];
      positions[(k * n + i) * 2 + 1] = Y[i];
    }
  }
  return { pasMs: PAS_DE_FOULE_MS, images, positions, rang };
}

/** La position d'une figure dans la foule à l'instant t, entre deux images. */
export function dansLaFoule(foule: Foule, username: string, t: number): Point | null {
  const i = foule.rang.get(username);
  if (i === undefined) return null;
  const n = foule.rang.size;
  const f = Math.max(0, Math.min(foule.images - 1.001, t / foule.pasMs));
  const a = Math.floor(f);
  const k = f - a;
  const o = (a * n + i) * 2;
  const o2 = o + n * 2;
  return {
    x: foule.positions[o] + (foule.positions[o2] - foule.positions[o]) * k,
    y: foule.positions[o + 1] + (foule.positions[o2 + 1] - foule.positions[o + 1]) * k,
  };
}
