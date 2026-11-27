/* c6df6487-c205-4909-b348-3ce077ba844e — Quel est le plus long système fluvial d'Amérique du Nord, long d'environ 6 000 km ? → Le Mississippi-Missouri. Sur la côte du golfe du Mexique, le haut Mississippi reste gris ; le Missouri coule en rose depuis les Rocheuses jusqu'à la confluence, et le Mississippi en aval le prolonge jusqu'à la mer : un seul trait, d'un bout à l'autre. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "fleuvemissouri";

// Projection simple : x suit la longitude ouest × cos 39°, y suit −latitude ; tracés de mémoire, villes repères en commentaire.
const K = 10.2; // px par degré de latitude
const COS = Math.cos((39 * Math.PI) / 180);
const xy = ([lat, ouest]: readonly number[]): [number, number] => [44 + (113 - ouest) * COS * K, 14 + (48.6 - lat) * K];

// Le Missouri, de sa source (Brower's Spring) à la confluence, au nord de Saint-Louis.
const MISSOURI = [
  [44.55, 111.47], [44.65, 112.55], [45.2, 112.64], [45.55, 112.33], [45.93, 111.5], [46.6, 111.85], [47.5, 111.3], [47.82, 110.67], [47.6, 108.7], [48.0, 106.45],
  [48.09, 105.64], [48.15, 103.62], [47.65, 101.4], [46.81, 100.78], [45.54, 100.43], [44.37, 100.35], [43.81, 99.33], [42.87, 97.4], [42.5, 96.4], [41.26, 95.94],
  [40.68, 95.86], [39.77, 94.85], [39.11, 94.6], [38.58, 92.17], [38.7, 91.44], [38.81, 90.12],
].map(xy);
// Le Mississippi en aval : Saint-Louis, Cairo, Memphis, Vicksburg, Bâton-Rouge, La Nouvelle-Orléans, l'embouchure.
const AVAL = [
  [38.81, 90.12], [38.63, 90.2], [37.3, 89.52], [37.0, 89.18], [36.59, 89.53], [35.15, 90.05], [34.53, 90.59], [33.4, 91.06], [32.35, 90.88], [31.56, 91.4],
  [31.0, 91.6], [30.45, 91.19], [29.95, 90.07], [29.28, 89.35], [29.05, 89.2],
].map(xy);
// Le haut Mississippi, du lac Itasca à la confluence : il ne compte pas dans le système.
const AMONT = [
  [47.24, 95.21], [47.47, 94.88], [47.24, 93.53], [46.36, 94.2], [45.56, 94.16], [44.98, 93.27], [44.56, 92.53], [43.8, 91.24], [42.5, 90.66], [41.84, 90.19],
  [41.52, 90.58], [40.81, 91.1], [40.4, 91.38], [39.71, 91.36], [38.89, 90.18], [38.81, 90.12],
].map(xy);
// La côte du golfe du Mexique, du Texas à la Floride.
const COTE = [
  [28.3, 96.7], [28.95, 95.35], [29.3, 94.8], [29.7, 93.85], [29.55, 92.5], [29.4, 91.3], [29.1, 90.6], [29.2, 90.0], [29.0, 89.15], [29.5, 89.5],
  [30.05, 89.6], [30.37, 89.1], [30.25, 88.1], [30.35, 87.2], [30.15, 85.7], [29.67, 85.36], [29.85, 84.6], [30.05, 84.2], [29.2, 83.05], [28.5, 82.65],
].map(xy);

const T_MISSOURI = 0.5, T_AVAL = 0.3;

export const dessin: Dessin = (P) => {
  // Le décor : la côte du golfe.
  P.trace(COTE, { pas: 2.6, r: 0.6, c: "gris" });
  // Le haut Mississippi, qui ne fait pas partie du compte.
  P.etape("goutte");
  P.trace(AMONT, { pas: 2, r: 0.7, c: "gris", t0: 0, t1: 0.3 });
  // Le Missouri, depuis les Rocheuses.
  P.etape("souffle");
  P.trace(MISSOURI, { pas: 1.5, r: 1.2, c: "rose", t0: 0, t1: T_MISSOURI });
  P.texte(102, 47, "Missouri", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Le carillon : le Mississippi en aval le prolonge jusqu'à la mer.
  P.etape("carillon");
  P.trace(AVAL, { pas: 1.5, r: 1.2, c: "rose", t0: 0, t1: T_AVAL });
  P.bille(AVAL[AVAL.length - 1][0], AVAL[AVAL.length - 1][1], 3, "rose", T_AVAL);
  P.texte(112, 170, "6 000 km", { police: "titre", taille: 26, c: "rose" });
};

// L'eau descend : une lueur court le long du trait, de la source à la mer.
const L_MISSOURI = MISSOURI.slice(1).reduce((s, [x, y], k) => s + Math.hypot(x - MISSOURI[k][0], y - MISSOURI[k][1]), 0);
const L_AVAL = AVAL.slice(1).reduce((s, [x, y], k) => s + Math.hypot(x - AVAL[k][0], y - AVAL[k][1]), 0);
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose" || p.r < 1) return [0, 0, 1, 1];
  const s = p.e === 2 ? (p.dt / T_MISSOURI) * L_MISSOURI : L_MISSOURI + Math.min(1, p.dt / T_AVAL) * L_AVAL;
  const u = s - (((t * 70) % (L_MISSOURI + L_AVAL + 80)) - 40);
  return [0, 0, 1 + 0.8 * Math.exp(-(u * u) / 120), 1];
};
