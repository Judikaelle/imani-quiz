/* 8da28315-df43-4a81-aa73-118a7bde4d9f — Avec l'Ouzbékistan, quel est l'unique autre pays au monde entièrement entouré de pays eux-mêmes sans accès à la mer (« doublement enclavé ») ? → Le Liechtenstein. La carte des Alpes : le Liechtenstein, minuscule, n'a pour voisins que la Suisse et l'Autriche, sans mer ; pour voir la mer, on passe deux frontières. */
import { aLaDemande, dansPoly, distBord, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "liechtensteinmer";
// Projection simple : x suit la longitude × cos(46,5°), y l'opposé de la latitude ; 40 unités par degré de latitude.
const K = 40, COS = Math.cos((46.5 * Math.PI) / 180), LON0 = 5.8, LAT0 = 49.2;
const proj = ([lat, lon]: number[]): [number, number] => [20 + (lon - LON0) * COS * K, 10 + (LAT0 - lat) * K];
const carte = (pts: number[][]) => pts.map(proj);
// Les frontières communes, écrites une fois (latitude, longitude).
const LI_OUEST = [[47.27, 9.53], [47.15, 9.49], [47.05, 9.48], [47.06, 9.6]];
const LI_EST = [[47.06, 9.6], [47.1, 9.63], [47.2, 9.6], [47.27, 9.53]];
const CH_AT = [[47.06, 9.6], [47.02, 9.88], [46.88, 10.1], [46.98, 10.4], [46.84, 10.48]];
const SUISSE = carte([
  [46.13, 5.96], [46.36, 6.07], [46.6, 6.3], [46.78, 6.45], [46.95, 6.65], [47.08, 6.85], [47.28, 6.95], [47.45, 6.95], [47.5, 7.15], [47.45, 7.35],
  [47.58, 7.58], [47.55, 7.9], [47.6, 8.2], [47.57, 8.45], [47.8, 8.6], [47.68, 8.85], [47.66, 9.17], [47.55, 9.4], [47.48, 9.55],
  ...LI_OUEST, ...CH_AT.slice(1),
  [46.63, 10.47], [46.55, 10.3], [46.23, 10.17], [46.35, 9.95], [46.38, 9.7], [46.32, 9.52], [46.5, 9.33], [46.3, 9.25], [46.1, 9.1], [45.82, 9.03],
  [46.0, 8.85], [46.1, 8.6], [46.3, 8.45], [46.43, 8.43], [46.25, 8.1], [46.1, 8.05], [45.93, 7.87], [45.97, 7.5], [45.87, 7.1], [46.1, 6.9],
  [46.4, 6.8], [46.4, 6.5], [46.45, 6.3], [46.3, 6.2], [46.2, 6.15],
]);
const AUTRICHE = carte([
  [47.5, 9.73], [47.55, 9.98], [47.45, 10.1], [47.55, 10.45], [47.58, 10.75], [47.42, 10.98], [47.47, 11.4], [47.58, 12.17], [47.67, 12.45], [47.56, 12.8],
  [47.8, 13.0], [48.26, 13.03], [48.57, 13.45], [48.77, 13.84], [48.6, 14.3], [48.77, 14.98], [49.02, 15.0], [48.82, 15.6], [48.78, 16.5], [48.62, 16.94],
  [48.1, 16.98], [48.0, 17.16], [47.75, 17.05], [47.68, 16.6], [47.4, 16.45], [47.0, 16.5], [46.87, 16.1], [46.68, 15.65], [46.65, 14.95], [46.43, 14.15],
  [46.52, 13.71], [46.65, 12.65], [46.9, 12.2], [47.08, 12.18], [47.0, 11.5], [46.77, 10.9],
  ...[...CH_AT].reverse(), ...LI_EST.slice(1), [47.48, 9.56],
]);
const LIECHTENSTEIN = carte([...LI_OUEST, ...LI_EST.slice(1, -1)]);
// La mer : le golfe de Gênes et le haut de l'Adriatique, fermés hors du cadre.
const LIGURE = carte([[43.5, 6.95], [43.7, 7.27], [43.78, 7.5], [43.88, 8.03], [44.3, 8.48], [44.42, 8.93], [44.3, 9.4], [44.1, 9.83], [43.87, 10.25], [43.55, 10.3], [43.3, 10.3], [43.3, 6.95]]);
const ADRIATIQUE = carte([
  [45.65, 13.77], [45.8, 13.53], [45.68, 13.38], [45.6, 12.88], [45.42, 12.37], [45.22, 12.28], [44.95, 12.53], [44.42, 12.28], [44.06, 12.57], [43.91, 12.91],
  [43.62, 13.52], [43.3, 13.7], [43.3, 16.6], [43.5, 16.44], [43.73, 15.9], [44.12, 15.23], [44.55, 14.95], [44.99, 14.9], [45.17, 14.69], [45.33, 14.44],
  [45.33, 14.3], [45.13, 14.2], [44.87, 13.85], [45.08, 13.64], [45.23, 13.6], [45.43, 13.52], [45.53, 13.57], [45.55, 13.73],
]);
// Le chemin vers la mer : la sortie du Liechtenstein (1), celle de la Suisse vers l'Italie (2), puis la lagune de Venise.
const DEPART = proj([47.16, 9.55]), PASSAGE1 = proj([47.055, 9.54]), PASSAGE2 = proj([46.35, 9.61]), MER = proj([45.42, 12.36]);
/**
 * Un polygone rastérisé une fois, au chargement : « dedans » et la distance au bord, exacts près du bord (à moins de
 * MARGE), lus dans une grille d'un pixel ailleurs. Le semis appelle l'un et l'autre des centaines de milliers de fois.
 */
const MARGE = 14;
function masque(pts: readonly (readonly number[])[]) {
  const x0 = Math.floor(Math.min(...pts.map((p) => p[0]))) - 1, y0 = Math.floor(Math.min(...pts.map((p) => p[1]))) - 1;
  const w = Math.ceil(Math.max(...pts.map((p) => p[0]))) + 2 - x0, h = Math.ceil(Math.max(...pts.map((p) => p[1]))) + 2 - y0;
  const plein = new Uint8Array(w * h), pres = new Uint8Array(w * h);
  // Le dedans, ligne par ligne, au centre de chaque pixel.
  for (let j = 0; j < h; j++) {
    const yc = y0 + j + 0.5;
    const xs: number[] = [];
    for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
      const [xi, yi] = pts[i], [xk, yk] = pts[k];
      if (yi > yc !== yk > yc) xs.push(((xk - xi) * (yc - yi)) / (yk - yi) + xi);
    }
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil(xs[q] - x0 - 0.5)); i < w && x0 + i + 0.5 <= xs[q + 1]; i++) plein[j * w + i] = 1;
  }
  // Les pixels proches du bord : un échantillon tous les 7 le long de chaque côté, marqué à MARGE + 4 autour.
  const R = MARGE + 4;
  for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
    const n = Math.max(1, Math.ceil(Math.hypot(pts[i][0] - pts[k][0], pts[i][1] - pts[k][1]) / 7));
    for (let s = 0; s <= n; s++) {
      const cx = Math.floor(pts[k][0] + ((pts[i][0] - pts[k][0]) * s) / n - x0), cy = Math.floor(pts[k][1] + ((pts[i][1] - pts[k][1]) * s) / n - y0);
      for (let jj = Math.max(0, cy - R); jj <= Math.min(h - 1, cy + R); jj++) pres.fill(1, jj * w + Math.max(0, cx - R), jj * w + Math.min(w - 1, cx + R) + 1);
    }
  }
  const case_ = (x: number, y: number) => {
    const i = Math.floor(x - x0), j = Math.floor(y - y0);
    return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i;
  };
  return {
    dedans: (x: number, y: number) => {
      const q = case_(x, y);
      return q < 0 ? false : pres[q] ? dansPoly(x, y, pts) : plein[q] === 1;
    },
    bord: (x: number, y: number) => {
      const q = case_(x, y);
      return q >= 0 && pres[q] ? distBord(x, y, pts) : MARGE;
    },
  };
}
const MASQUE = aLaDemande(() => new Map([SUISSE, AUTRICHE, LIGURE, ADRIATIQUE].map((pts) => [pts, masque(pts)] as const)));
const pays = (pts: [number, number][]) => {
  const m = MASQUE().get(pts)!;
  return (x: number, y: number) => y <= 232 && m.dedans(x, y);
};
export const dessin: Dessin = (P) => {
  // La Suisse, puis l'Autriche : aucune n'a de côte.
  P.etape("souffle");
  forme(P, pays(SUISSE), [20, 60, 140, 140], "gris", { d: 1.8, r: 0.65, fond: 0.18, t: (x) => (0.3 * (x - 20)) / 120 });
  P.trace(SUISSE, { ferme: true, pas: 1.6, r: 0.6, c: "encre", t0: 0, t1: 0.3 });
  P.etape("souffle");
  forme(P, pays(AUTRICHE), [120, 15, 345, 125], "gris", { d: 1.8, r: 0.65, fond: 0.18, t: (x) => (0.3 * (x - 120)) / 220 });
  P.trace(AUTRICHE, { ferme: true, pas: 1.6, r: 0.6, c: "encre", t0: 0, t1: 0.3 });
  // Leur frontière commune, et celles du Liechtenstein, bien marquées.
  for (const f of [CH_AT, LI_OUEST, LI_EST]) P.trace(carte(f), { pas: 1.1, r: 0.85, c: "encre", t0: 0.3, t1: 0.3 });
  // La mer, loin au sud.
  P.etape("souffle");
  for (const m of [LIGURE, ADRIATIQUE])
    P.semer(pays(m), [20, 120, 345, 233], { d: 2, r: 0.65, c: "bleu", proba: (x, y) => 0.3 + 0.7 * Math.exp(-MASQUE().get(m)!.bord(x, y) / 4), t: (_x, y) => (0.3 * (y - 120)) / 113 });
  // Les côtes, d'un trait.
  P.trace(LIGURE.slice(0, 10), { pas: 1.5, r: 0.7, c: "bleu", t0: 0, t1: 0.3 });
  P.trace([...ADRIATIQUE.slice(13), ...ADRIATIQUE.slice(0, 11)], { pas: 1.5, r: 0.7, c: "bleu", t0: 0, t1: 0.3 });
  // Le Liechtenstein, entre les deux.
  P.etape("goutte");
  P.semer((x, y) => dansPoly(x, y, LIECHTENSTEIN) || distBord(x, y, LIECHTENSTEIN) < 0.8, [115, 75, 132, 100], { d: 0.6, r: 0.6, c: "rose" });
  P.cercle(DEPART[0], DEPART[1], 10, { pas: 1.8, r: 0.6, c: "rose" });
  P.ligne(DEPART[0], DEPART[1] - 12, DEPART[0], 34, { pas: 2, r: 0.55, c: "rose" });
  P.texte(DEPART[0], 24, "Liechtenstein", { police: "sans", gras: true, taille: 15, c: "rose" });
  // Première frontière : on entre en Suisse.
  P.etape("tic");
  P.ligne(PASSAGE1[0] - 5, PASSAGE1[1] + 2, PASSAGE1[0] + 5, PASSAGE1[1] + 2, { pas: 1.2, r: 0.8, c: "encre" });
  P.texte(PASSAGE1[0] - 17, PASSAGE1[1] + 4, "1", { police: "titre", taille: 15, c: "encre" });
  // Deuxième frontière : on sort de la Suisse, en Italie.
  P.etape("tic");
  P.ligne(PASSAGE1[0], PASSAGE1[1] + 2, PASSAGE2[0], PASSAGE2[1], { pas: 2.2, r: 0.8, c: "rose", t0: 0, t1: 0.15 });
  P.ligne(PASSAGE2[0] - 5, PASSAGE2[1], PASSAGE2[0] + 5, PASSAGE2[1], { pas: 1.2, r: 0.8, c: "encre", t0: 0.15, t1: 0.15 });
  P.texte(PASSAGE2[0] - 17, PASSAGE2[1] + 2, "2", { police: "titre", taille: 15, c: "encre" });
  // Et enfin la mer.
  P.etape("carillon");
  P.ligne(PASSAGE2[0], PASSAGE2[1], MER[0], MER[1], { pas: 2.2, r: 0.8, c: "rose", t0: 0, t1: 0.3 });
  P.bille(MER[0], MER[1], 4.5, "rose", 0.3);
};
// Le Liechtenstein bat doucement ; une vague parcourt la mer.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "bleu") {
    const u = p.x - (((t * 70) % 400) - 20);
    return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 400), 1];
  }
  if (p.c === "rose" && Math.hypot(p.x - DEPART[0], p.y - DEPART[1]) < 10) return [0, 0, 1 + 0.35 * Math.max(0, Math.sin(t * 2.6)), 1];
  return [0, 0, 1, 1];
};
