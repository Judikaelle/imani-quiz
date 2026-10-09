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
 * LA GÉOMÉTRIE EST EN FRACTIONS D'UNE SCÈNE DE 16 SUR 11, comme la maquette :
 * `x` en largeur, `y` en hauteur. Les distances qui doivent rester rondes se
 * comptent en unités réelles (×16, ×11).
 */

import { DUREE_DE_REVELATION_MS } from "@/lib/multi/royale";
import type { SortDeJoueur } from "@/lib/multi/resolution";
import type { EntreeDeSaisie, PasDeTrajet } from "@/lib/multi/trajet";
import { explicationCourte } from "@/lib/quiz/explication";

/* ---------------------------------------------------------------------------
   LE MOT DE LA FIN
   --------------------------------------------------------------------------- */

export interface MotDeLaFin {
  /** L'astuce de la question, ou son information complémentaire. */
  quoi: "astuce" | "info";
  texte: string;
}

/**
 * Ce qu'un avatar dit à la fin : l'astuce d'abord — c'est elle qui fait
 * retenir —, sinon l'information complémentaire, sans son adresse de source et
 * coupée à une longueur qui se lit dans le temps de la scène.
 */
export function motDeLaFin(question: { mnemonic: string | null; explanation: string | null }): MotDeLaFin | null {
  const astuce = question.mnemonic?.trim() ?? "";
  if (astuce) return { quoi: "astuce", texte: astuce };
  const info = explicationCourte(question.explanation).trim();
  return info ? { quoi: "info", texte: info } : null;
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
/** Du vert au mot de la fin, puis le temps de le lire. */
export const MOT_APRES_MS = 900;
export const MOT_MS = 4_600;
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

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const LARGEUR = 16;
const HAUTEUR = 11;

/** Où se tiennent les cases : entre les deux colonnes, sous l'énoncé, au-dessus du mot de la fin. */
export const ZONE_DES_CASES: Rect = { x: 0.215, y: 0.19, w: 0.57, h: 0.58 };
/** La bande du haut de chaque case, réservée à la réponse : la foule n'y entre pas. */
export const ZONE_DE_REPONSE = 0.27;
/** Où l'orateur se tient pour dire le mot de la fin. */
export const PLACE_DE_L_ORATEUR = { x: 0.3, y: 0.885 };

/**
 * Deux à cinq cases, deux par rangée — la grille de la question —, la dernière
 * centrée quand elle est seule sur la sienne.
 */
export function dispositionDesCases(n: number): Rect[] {
  const A = ZONE_DES_CASES;
  const colonnes = n <= 1 ? 1 : 2;
  const rangees = Math.max(1, Math.ceil(n / colonnes));
  const ecartX = 0.03;
  const ecartY = 0.05;
  const w = (A.w - ecartX * (colonnes - 1)) / colonnes;
  const h = (A.h - ecartY * (rangees - 1)) / rangees;
  return Array.from({ length: n }, (_, i) => {
    const rangee = Math.floor(i / colonnes);
    const seule = colonnes === 2 && i === n - 1 && n % 2 === 1;
    const x = seule ? A.x + (A.w - w) / 2 : A.x + (i % colonnes) * (w + ecartX);
    return { x, y: A.y + rangee * (h + ecartY), w, h };
  });
}

/** Là où la foule se tient dans une case : sous la bande de la réponse. */
export function aireDeLaFoule(r: Rect): Rect {
  return { x: r.x + 0.05 * r.w, y: r.y + ZONE_DE_REPONSE * r.h, w: 0.9 * r.w, h: (0.96 - ZONE_DE_REPONSE) * r.h };
}

/** Le plus grand diamètre d'une figure dans une case, en fraction de largeur. */
const DIAMETRE_MAX = 0.05;

/**
 * La place `k` d'une case qui doit pouvoir en tenir `capacite` : la plus grande
 * taille qui fait tenir la case la plus pleine, sans que deux figures se
 * recouvrent. Un quadrillage, rempli rangée par rangée depuis le haut — les
 * premiers arrivés devant.
 */
export function placeDansLaCase(k: number, capacite: number, r: Rect): { x: number; y: number; diametre: number } {
  const aire = aireDeLaFoule(r);
  const aw = aire.w * LARGEUR;
  const ah = aire.h * HAUTEUR;
  const c = Math.max(1, capacite);
  let meilleur = { colonnes: 1, rangees: c, cote: 0 };
  for (let colonnes = 1; colonnes <= c; colonnes++) {
    const rangees = Math.ceil(c / colonnes);
    const cote = Math.min(aw / colonnes, ah / rangees);
    if (cote > meilleur.cote) meilleur = { colonnes, rangees, cote };
  }
  const { colonnes, rangees, cote } = meilleur;
  const diametreReel = Math.min(cote * 0.92, DIAMETRE_MAX * LARGEUR);
  const ox = aire.x * LARGEUR + (aw - colonnes * cote) / 2;
  const oy = aire.y * HAUTEUR + (ah - rangees * cote) / 2;
  const i = Math.max(0, Math.min(c - 1, k));
  return {
    x: (ox + ((i % colonnes) + 0.5) * cote) / LARGEUR,
    y: (oy + (Math.floor(i / colonnes) + 0.5) * cote) / HAUTEUR,
    diametre: diametreReel / LARGEUR,
  };
}

export interface TuileDeColonne extends Rect {
  cote: "gauche" | "droite";
  /** Le centre de la figure dans la tuile : d'où la boule s'élève, où elle revient. */
  ancre: { x: number; y: number };
  /** Le diamètre de la figure dans la tuile, en fraction de largeur. */
  taille: number;
  /** Combien de tuiles par rangée dans cette colonne : le nom ne se lit plus à trois. */
  parRangee: number;
}

const COLONNES = { gauche: { x: 0.012 }, droite: { x: 0.822 } } as const;
const COLONNE_W = 0.166;
const COLONNE_Y = 0.13;
const COLONNE_H = 0.84;

/**
 * La tuile de la `i`-ème figure d'une table de `n`, dans l'ordre d'arrivée : la
 * première moitié à gauche, le reste à droite, comme les colonnes de la
 * question (colonnes-de-royale.tsx). Une, deux ou trois tuiles par rangée selon
 * le monde, pour que cinquante tiennent.
 */
export function tuileDeColonne(i: number, n: number): TuileDeColonne {
  const aGauche = Math.ceil(n / 2);
  const cote = i < aGauche ? "gauche" : "droite";
  const rang = cote === "gauche" ? i : i - aGauche;
  const nombre = cote === "gauche" ? aGauche : n - aGauche;
  const parRangee = nombre <= 8 ? 1 : nombre <= 18 ? 2 : 3;
  const rangees = Math.max(1, Math.ceil(nombre / parRangee));
  const w = COLONNE_W / parRangee;
  const h = Math.min(COLONNE_H / rangees, parRangee === 1 ? 0.1 : 0.12);
  const x = COLONNES[cote].x + (rang % parRangee) * w;
  const y = COLONNE_Y + Math.floor(rang / parRangee) * h;
  const taille = Math.min(w * LARGEUR * 0.46, h * HAUTEUR * 0.5) / LARGEUR;
  return { cote, x, y, w, h, parRangee, taille, ancre: { x: x + w / 2, y: y + h * 0.38 } };
}

/** Les rangée et colonne d'une case dans la grille de deux colonnes ; la dernière, seule et centrée, à « 0,5 ». */
function caseEnGrille(i: number, n: number): { rangee: number; colonne: number } {
  const seule = i === n - 1 && n % 2 === 1 && n > 1;
  return { rangee: Math.floor(i / 2), colonne: seule ? 0.5 : i % 2 };
}

/**
 * Deux cases voisines pour la croix directionnelle : côte à côte, ou l'une
 * au-dessus de l'autre. La dernière, seule et centrée, touche les deux cases du
 * dessus.
 */
export function casesVoisines(a: number, b: number, n: number): boolean {
  if (a === b) return false;
  const A = caseEnGrille(a, n);
  const B = caseEnGrille(b, n);
  if (A.rangee === B.rangee) return Math.abs(A.colonne - B.colonne) === 1;
  return Math.abs(A.rangee - B.rangee) === 1 && Math.abs(A.colonne - B.colonne) <= 0.5;
}

/** Le plus court chemin de case voisine en case voisine, `a` exclu, `b` compris. */
function cheminDeCases(a: number, b: number, n: number, hasard: () => number): number[] {
  if (a === b) return [];
  const precedent = new Map<number, number>([[a, -1]]);
  const file = [a];
  while (file.length > 0) {
    const ici = file.shift()!;
    if (ici === b) break;
    // L'ordre des voisines est tiré : deux chemins aussi courts se valent.
    const voisines = Array.from({ length: n }, (_, k) => k).filter((k) => casesVoisines(ici, k, n) && !precedent.has(k));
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
  tuile: TuileDeColonne;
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
  mot: { de: number; a: number } | null;
  retour: number;
  fin: number;
}

export interface PlanDeTrappe {
  cases: CaseDeTrappe[];
  figures: FigureDeTrappe[];
  temps: TempsDeTrappe;
  mot: MotDeLaFin | null;
  /** La case la plus pleine : c'est elle qui fixe la taille des figures. */
  capacite: number;
  /** Le diamètre d'une figure dans les cases, en fraction de largeur. */
  diametre: number;
  geometrie: { cases: Rect[] };
  bulles: Bulle[];
  /** En lice avant, et après ce tour. */
  enLiceAvant: number;
  enLiceApres: number;
}

const tDuRejeu = (ms: number, chronoMs: number) =>
  SORTIE_MS + Math.max(0, Math.min(1, chronoMs > 0 ? ms / chronoMs : 1)) * REJEU_MS;

/**
 * Tout ce que la scène va jouer, décidé d'un coup.
 */
export function planDeTrappe(e: EntreeDeTrappe): PlanDeTrappe {
  const n = e.propositions.length;
  const indexDe = new Map(e.propositions.map((p, i) => [p, i]));
  const enJeu = new Set(e.ordre);
  // L'ordre d'arrivée dans la salle : celui des sorts, comme les colonnes de la question.
  const sorts = e.sorts.filter((s) => enJeu.has(s.username));
  const rects = dispositionDesCases(n);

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
  const diametre = placeDansLaCase(0, capacite, rects[0] ?? ZONE_DES_CASES).diametre;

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
  const mot = e.mot ? { de: verdict + MOT_APRES_MS, a: verdict + MOT_APRES_MS + MOT_MS } : null;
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

  const figures: FigureDeTrappe[] = sorts.map((s, rang) => {
    const r = tirage(hacher(`${e.questionId}|${e.tour}|${s.username}`));
    const delai = r();
    const phase = r() * Math.PI * 2;
    const sens: 1 | -1 = r() < 0.5 ? -1 : 1;
    const tuile = tuileDeColonne(rang, sorts.length);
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
    const finale = caseFinale !== null ? placeDansLaCase(place, capacite, rects[caseFinale]) : null;
    const pointDans = (c: number) => {
      const a = aireDeLaFoule(rects[c]);
      return { x: a.x + (0.2 + r() * 0.6) * a.w, y: a.y + (0.25 + r() * 0.5) * a.h };
    };
    let dernierT = pret;
    let ici: number | null = null;
    const aller = (c: number, t: number, mv: number, bond: boolean, courbe: number, point?: { x: number; y: number }) => {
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
            ? cheminDeCases(ici!, c, n, r)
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
          x: tuile.ancre.x + (tuile.cote === "gauche" ? 1 : -1) * (0.02 + r() * 0.05),
          y: tuile.ancre.y - 0.03 - r() * 0.05,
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
      const rect = rects[caseFinale];
      const u = finale ? (finale.x - rect.x) / rect.w : 0.5;
      tChute = ouvertures.get(caseFinale)! + 160 + Math.abs(u - 0.5) * 2 * 380 + delai * 60;
    }
    const tRetour = tChute === null ? retour + delai * ETALEMENT_DU_RETOUR_MS : null;
    const sort = s.viesApres <= 0;
    return {
      username: s.username,
      avatar: s.avatar,
      moi: s.username === e.monUsername,
      entree,
      tuile,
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
    diametre,
    geometrie: { cases: rects },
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
  /** L'échelle, par rapport au diamètre des figures dans les cases. */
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

function versLeLong(a: { x: number; y: number }, b: { x: number; y: number }, p: number, courbe: number) {
  const e = doux(p);
  const x = a.x + (b.x - a.x) * e;
  const y = a.y + (b.y - a.y) * e;
  if (courbe === 0) return { x, y };
  // Le pas de côté, perpendiculaire au trajet, en unités réelles.
  const dx = (b.x - a.x) * LARGEUR;
  const dy = (b.y - a.y) * HAUTEUR;
  const decale = Math.sin(Math.PI * p) * courbe;
  return { x: x + (-dy * decale) / LARGEUR, y: y + (dx * decale) / HAUTEUR };
}

/** Où la figure va librement — sortie, trajet, attente —, sans chute ni retour. */
function positionLibre(f: FigureDeTrappe, t: number, plan: PlanDeTrappe): { x: number; y: number; s: number } {
  const maison = f.tuile.ancre;
  const echelleMaison = f.tuile.taille / plan.diametre;
  const envol = { x: maison.x + (f.tuile.cote === "gauche" ? 0.025 : -0.025), y: maison.y - 0.05 };
  const pret = f.tSortie + ENVOL_MS;
  if (t < pret) {
    const p = Math.max(0, (t - f.tSortie) / ENVOL_MS);
    const pos = versLeLong(maison, envol, p, 0);
    return { ...pos, s: echelleMaison + (1 - echelleMaison) * doux(p) };
  }
  let depuis = envol;
  for (const e of f.etapes) {
    const t0 = e.t - e.mv;
    if (t < t0) return { ...depuis, s: 1 };
    if (t < e.t) {
      const p = (t - t0) / e.mv;
      const pos = versLeLong(depuis, e, p, e.courbe);
      // Un bond : la figure monte un peu au milieu du saut.
      return { x: pos.x, y: e.bond ? pos.y - Math.sin(Math.PI * p) * 0.025 : pos.y, s: 1 };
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
  const maison = f.tuile.ancre;
  const echelleMaison = f.tuile.taille / plan.diametre;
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
      return { x: depart.x, y: depart.y + 0.08 * ep, s: 1 - 0.5 * ep, a: 1 - p, rot: 0, eteinte, onde: null };
    }
    const rect = plan.geometrie.cases[f.caseFinale];
    const centre = rect.x + rect.w / 2;
    return {
      x: depart.x + (centre - depart.x) * 0.55 * ep,
      y: depart.y + plan.diametre * (LARGEUR / HAUTEUR) * 0.3 * ep,
      s: 1 - 0.94 * ep,
      a: 1 - 0.9 * p,
      rot: p * 3 * f.sens * (180 / Math.PI),
      eteinte,
      onde: null,
    };
  }

  // Le retour vers la colonne.
  if (f.tRetour !== null && t >= f.tRetour) {
    const p = (t - f.tRetour) / RETOUR_MS;
    if (p >= 1) return cache;
    const depart = f.orateur ? { ...PLACE_DE_L_ORATEUR, s: 1.6 } : positionLibre(f, f.tRetour, plan);
    const pos = versLeLong(depart, maison, p, 0.15 * f.sens);
    return { ...pos, s: depart.s + (echelleMaison - depart.s) * doux(p), a: 1, rot: 0, eteinte: false, onde: null };
  }

  const ici = positionLibre(f, t, plan);
  let { x, y } = ici;
  let s = ici.s;

  // L'orateur s'avance au milieu, grandit, et parle.
  if (f.orateur && plan.temps.mot && t >= plan.temps.mot.de - 600) {
    const p = Math.min(1, (t - (plan.temps.mot.de - 600)) / 600);
    const pos = versLeLong(ici, PLACE_DE_L_ORATEUR, p, 0);
    return { ...pos, s: 1 + 0.6 * doux(p), a: 1, rot: 0, eteinte: false, onde: null };
  }

  // La peur : dernière vie, de l'annonce au vert — ou à la chute.
  if (f.stress && t >= plan.temps.annonce && t < plan.temps.verdict) x += 0.0018 * Math.sin(t / 22 + f.phase);
  // Le saut de joie, au vert.
  if (f.juste) {
    const saut = plan.temps.verdict + f.delai * 160;
    if (t >= saut && t < saut + 420) y -= 0.03 * Math.sin((Math.PI * (t - saut)) / 420);
  }
  // Une figure posée respire un peu ; celle qui attend sa case aussi.
  y += 0.0025 * Math.sin(t / 380 + f.phase);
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
