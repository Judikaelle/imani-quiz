/**
 * Les pinceaux partagés des dessins des questions, et ce qui les fait vivre.
 *
 * Portés de la maquette « Le truc qui reste » (Tony et Claude, 27 octobre
 * 2026), où ils ont servi à cent dessins. Deux familles :
 *
 * - les FORMES, posées avec le pinceau du moteur (lib/dessins/planche.ts) et
 *   sa règle de toujours : un bord serré, un dedans clairsemé — une forme se
 *   lit par son contour ;
 * - les VIES, qui font bouger un dessin une fois posé : une vie reçoit un
 *   point, son rang et le temps, et rend son écart `[dx, dy, échelle,
 *   opacité]`. Le geste vient du sujet — des pièces qui tournent, une
 *   mâchoire qui claque —, et le rendu ajoute de lui-même un léger
 *   frémissement à tous les points (lib/dessins/rendu.ts).
 */

import {
  dansPoly as dansPolyDuMoteur,
  distBord as distBordDuMoteur,
  distSeg as distSegDuMoteur,
  type Couleur,
  type OptionsDeSemis,
  type Pinceau,
  type PointDuDessin,
  type Pt,
  type Son,
  type TexteDuDessin,
} from "@/lib/dessins/planche";

/** Une suite de points, comme on l'écrit : `[[x, y], …]`. */
export type Points = ReadonlyArray<readonly number[]>;
/** L'écart d'un point à l'instant t : `[dx, dy, échelle, opacité]`. */
export type Ecart = readonly [number, number, number, number];
export type Vie = (p: PointDuDessin, i: number, t: number) => Ecart;
/** L'écart d'un texte : `[dx, dy, échelle x, échelle y, rotation]`. */
export type VieDeTexte = (tx: TexteDuDessin, t: number) => readonly [number, number, number, number, number?];
export type Dessin = (P: Pinceau) => void;

/**
 * Un calcul lourd, fait au premier appel puis gardé : `const CARTE =
 * aLaDemande(() => raster(…))`, lu `CARTE()`. Le catalogue charge tous les
 * dessins d'un coup — sur le téléphone de qui joue, et au réveil du serveur —,
 * et n'en montre qu'un : un masque ne se calcule jamais au chargement d'un
 * fichier (gardé par lib/dessins/chargement.test.ts).
 */
export function aLaDemande<T>(calcul: () => T): () => T {
  let fait: { v: T } | undefined;
  return () => (fait ??= { v: calcul() }).v;
}

const enPts = (pts: Points) => pts as unknown as readonly Pt[];
export const dansPoly = (x: number, y: number, pts: Points) => dansPolyDuMoteur(x, y, enPts(pts));
export const distBord = (x: number, y: number, pts: Points) => distBordDuMoteur(x, y, enPts(pts));
export const distSeg = (x: number, y: number, a: readonly number[], b: readonly number[]) => distSegDuMoteur(x, y, a as unknown as Pt, b as unknown as Pt);
export const dist = (x: number, y: number, a: number, b: number) => Math.hypot(x - a, y - b);
export const borne = (u: number) => Math.max(0, Math.min(1, u));
export const poly = (n: number, cx: number, cy: number, R: number, rot = 0): Pt[] =>
  Array.from({ length: n }, (_, k) => {
    const a = rot + (2 * Math.PI * k) / n;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)] as const;
  });
export const boite = (pts: Points, m = 2): [number, number, number, number] => [
  Math.min(...pts.map((p) => p[0])) - m,
  Math.min(...pts.map((p) => p[1])) - m,
  Math.max(...pts.map((p) => p[0])) + m,
  Math.max(...pts.map((p) => p[1])) + m,
];
export const rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

/* ---------- Formes ---------- */

type OptionsDAplat = OptionsDeSemis & { fond?: number; bord?: number };

/** Un aplat : grains serrés au bord, clairsemés dedans — LA règle de tous les dessins. */
export function aplat(P: Pinceau, pts: Points, c: OptionsDeSemis["c"], o: OptionsDAplat = {}): void {
  const fond = o.fond ?? 0.3;
  const bord = o.bord ?? 4;
  P.semer((x, y) => dansPoly(x, y, pts), boite(pts), {
    d: 1.7,
    r: 0.7,
    c,
    proba: (x, y) => fond + (1 - fond) * Math.exp(-distBord(x, y, pts) / bord),
    ...o,
  });
}

/** La même chose pour n'importe quelle forme, donnée par `dedans(x, y)`. */
export function forme(
  P: Pinceau,
  dedans: (x: number, y: number) => boolean,
  bte: readonly [number, number, number, number],
  c: OptionsDeSemis["c"],
  o: OptionsDeSemis & { fond?: number; e?: number } = {},
): void {
  const e = o.e ?? 2.4;
  const fond = o.fond ?? 0.3;
  P.semer(dedans, bte, {
    d: 1.5,
    r: 0.7,
    c,
    ...o,
    proba: (x, y) => (!dedans(x + e, y) || !dedans(x - e, y) || !dedans(x, y + e) || !dedans(x, y - e) ? 1 : fond),
  });
}

/** Une sphère éclairée d'en haut à gauche : l'ombre se fait en serrant les grains. */
export function sphere(P: Pinceau, cx: number, cy: number, R: number, clair: Couleur, sombre: Couleur, o: { d?: number; t?: (x: number, y: number) => number } = {}): void {
  const ombre = (x: number, y: number) => borne(dist(x, y, cx - R * 0.4, cy - R * 0.45) / (R * 1.5));
  P.semer((x, y) => dist(x, y, cx, cy) <= R, [cx - R, cy - R, cx + R, cy + R], {
    d: o.d ?? 1.8,
    r: (x, y) => 0.5 + 0.45 * ombre(x, y),
    c: (x, y) => (P.rng() < ombre(x, y) ** 2 * 0.9 ? sombre : clair),
    proba: (x, y) => 0.12 + 0.88 * borne(dist(x, y, cx - R * 0.4, cy - R * 0.45) / (R * 1.4)),
    t: o.t ?? ((x, y) => (0.4 * dist(x, y, cx, cy)) / R),
  });
}

/** Un anneau (une ellipse épaisse) : les zéros, les anneaux, les orbites pleines. */
export function anneau(P: Pinceau, cx: number, cy: number, rx: number, ry: number, epaisseur: number, c: Couleur, o: OptionsDeSemis = {}): void {
  const k = 1 - epaisseur / Math.min(rx, ry);
  P.semer(
    (x, y) => {
      const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      return q < 1 && q > k * k;
    },
    [cx - rx, cy - ry, cx + rx, cy + ry],
    { d: 1.3, r: 0.65, c, t: (x, y) => (0.25 * (Math.atan2(y - cy, x - cx) + Math.PI)) / (2 * Math.PI), ...o },
  );
}

export function etoile(P: Pinceau, cx: number, cy: number, R: number, c: Couleur, t = 0): void {
  const pts = Array.from({ length: 10 }, (_, k) => {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 ? R * 0.42 : R;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  P.semer((x, y) => dansPoly(x, y, pts), boite(pts), { d: 1.15, r: 0.6, c, t: () => t + P.rng() * 0.05 });
}

/** Les côtés d'un polygone, un par étape. */
export function bords(P: Pinceau, pts: Points, c: Couleur, son: Son = "goutte"): void {
  pts.forEach((A, k) => {
    const B = pts[(k + 1) % pts.length];
    P.etape(son);
    P.ligne(A[0], A[1], B[0], B[1], { pas: 2.6, r: 1.25, c, t0: 0, t1: 0.2 });
  });
}

/** Un nuage (une ville, une foule) : dense au centre. */
export function nuage(P: Pinceau, Q: readonly number[], c: Couleur, R = 40): void {
  P.disque(Q[0], Q[1], R, {
    d: 2.4,
    r: (x, y) => 1.2 - (0.6 * dist(x, y, Q[0], Q[1])) / R,
    c,
    proba: (x, y) => 1 - 0.85 * Math.pow(dist(x, y, Q[0], Q[1]) / R, 1.3),
    t: (x, y) => (0.3 * dist(x, y, Q[0], Q[1])) / R,
  });
}

/** Une barre de graphique, qui pousse de bas en haut. */
export function barre(P: Pinceau, x: number, bas: number, haut: number, largeur: number, c: Couleur): void {
  P.semer(() => true, [x - largeur / 2, haut, x + largeur / 2, bas], {
    d: 1.7,
    r: 0.7,
    c,
    proba: (px) => 0.35 + 0.65 * Math.exp(-Math.min(px - (x - largeur / 2), x + largeur / 2 - px) / 2.5),
    t: (_px, py) => (0.5 * (bas - py)) / Math.max(1, bas - haut),
  });
}

/* ---------- Ce qui fait vivre un dessin posé ---------- */

export const RIEN: Ecart = [0, 0, 1, 1];

/** Le rang du centre le plus proche de (x, y). */
export function proche(x: number, y: number, cs: Points): number {
  let k = 0;
  let m = Infinity;
  cs.forEach(([a, b], i) => {
    const d = (x - a) ** 2 + (y - b) ** 2;
    if (d < m) {
      m = d;
      k = i;
    }
  });
  return k;
}

/** L'écart qui fait tourner un point de l'angle `a` autour de (cx, cy). */
export function tourne(p: { x: number; y: number }, cx: number, cy: number, a: number): [number, number] {
  const dx = p.x - cx;
  const dy = p.y - cy;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [dx * c - dy * s - dx, dx * s + dy * c - dy];
}

/** Une lueur qui fait le tour de (cx, cy) : l'échelle du point au passage. */
export function lueur(p: { x: number; y: number }, cx: number, cy: number, t: number, v = 0.22, ampl = 0.7): number {
  const a = Math.atan2(p.y - cy, p.x - cx) / (2 * Math.PI) + 0.5;
  let u = (a - t * v) % 1;
  if (u < 0) u += 1;
  return 1 + ampl * Math.exp(-(Math.min(u, 1 - u) ** 2) / 0.003);
}

type Filtre = (p: PointDuDessin) => boolean;
interface OptionsDeVie {
  filtre?: Filtre;
  ampl?: number;
  v?: number;
}
const tous: Filtre = () => true;

/** Des vies toutes faites ; chacune prend `{ filtre, ampl, v }`. */
export const vies = {
  /** Une lueur fait le tour d'un centre. */
  lueur:
    (cx: number, cy: number, o: OptionsDeVie = {}): Vie =>
    (p, _i, t) =>
      (o.filtre ?? tous)(p) ? [0, 0, lueur(p, cx, cy, t, o.v ?? 0.22, o.ampl ?? 0.7), 1] : RIEN,
  /** La forme respire autour d'un centre. */
  respire:
    (cx: number, cy: number, o: OptionsDeVie = {}): Vie =>
    (p, _i, t) => {
      if (!(o.filtre ?? tous)(p)) return RIEN;
      const s = (o.ampl ?? 0.025) * Math.sin(t * (o.v ?? 1.6));
      return [(p.x - cx) * s, (p.y - cy) * s, 1, 1];
    },
  /** Elle flotte de haut en bas, en ondulant le long de x. */
  flotte:
    (o: OptionsDeVie & { onde?: number } = {}): Vie =>
    (p, _i, t) =>
      (o.filtre ?? tous)(p) ? [0, (o.ampl ?? 2.4) * Math.sin(t * (o.v ?? 1.2) + p.x * (o.onde ?? 0.012)), 1, 1] : RIEN,
  /** Une vague de grossissement passe le long de x (ou de y). */
  vague:
    (o: OptionsDeVie & { axe?: "x" | "y"; long?: number; large?: number } = {}): Vie =>
    (p, _i, t) => {
      if (!(o.filtre ?? tous)(p)) return RIEN;
      const q = o.axe === "y" ? p.y : p.x;
      const u = q - (((t * (o.v ?? 90)) % ((o.long ?? 360) + 60)) - 30);
      return [0, 0, 1 + (o.ampl ?? 0.7) * Math.exp(-(u * u) / (o.large ?? 90)), 1];
    },
  /** Elle se balance autour d'un pivot. */
  balance:
    (px: number, py: number, o: OptionsDeVie = {}): Vie =>
    (p, _i, t) =>
      (o.filtre ?? tous)(p) ? [...tourne(p, px, py, (o.ampl ?? 0.05) * Math.sin(t * (o.v ?? 1.2))), 1, 1] : RIEN,
  /** Elle tourne en continu autour d'un centre. */
  tourne:
    (cx: number, cy: number, o: OptionsDeVie = {}): Vie =>
    (p, _i, t) =>
      (o.filtre ?? tous)(p) ? [...tourne(p, cx, cy, t * (o.v ?? 0.3)), 1, 1] : RIEN,
  /** Elle s'allume élément par élément (des centres donnés), à tour de rôle. */
  tour:
    (centres: Points, o: OptionsDeVie = {}): Vie =>
    (p, _i, t) => {
      if (!(o.filtre ?? tous)(p)) return RIEN;
      const k = proche(p.x, p.y, centres);
      return [0, 0, k === Math.floor(t * (o.v ?? 1.5)) % centres.length ? (o.ampl ?? 1.7) : 1, 1];
    },
  /** Plusieurs vies, chacune pour ses points : la première qui accepte le point l'emporte. */
  selon: (...paires: ReadonlyArray<readonly [Filtre, Vie]>): Vie => {
    // Il refuse un appel mal formé, au lieu de ne garder que la première paire en silence.
    paires.forEach((pr, k) => {
      if (!Array.isArray(pr) || pr.length !== 2 || typeof pr[0] !== "function" || typeof pr[1] !== "function")
        throw new Error(`vies.selon : la paire n° ${k + 1} doit être [filtre, vie]`);
    });
    return (p, i, t) => {
      for (const [filtre, vie] of paires) if (filtre(p)) return vie(p, i, t);
      return RIEN;
    };
  },
};
