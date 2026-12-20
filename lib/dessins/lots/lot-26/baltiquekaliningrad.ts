/* c66fcafd-7684-4d41-b74b-53b8edd4d201 — Quelle exclave russe sur la mer Baltique, coincée entre la Pologne et la Lituanie, est séparée du reste du territoire russe par plusieurs centaines de kilomètres ? → L'oblast de Kaliningrad. La Russie à l'est, puis la Lituanie et la Biélorussie qui s'allument entre elle et la Baltique ; au carillon, l'exclave s'allume en rose, et le trajet par la route ou le rail traverse ces deux pays pour la rejoindre. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "baltiquekaliningrad";

// Projection simple : x suit la longitude × cos(55,2°), y suit −latitude ; 38 unités par degré de latitude.
const K = 38, COS = Math.cos((55.2 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon - 24.8) * COS * K, 120 - (lat - 55.2) * K];

// Les frontières et les côtes, de mémoire, en (latitude, longitude). Les lagunes comptent comme terre.
const KAL_LT: [number, number][] = [[54.36, 22.79], [54.6, 22.75], [54.8, 22.85], [55.0, 22.6], [55.05, 22.2], [55.08, 21.88], [55.15, 21.6], [55.3, 21.25], [55.28, 20.97]];
const KAL_PL: [number, number][] = [[54.45, 19.63], [54.42, 20.3], [54.4, 21.0], [54.38, 22.0], [54.36, 22.79]];
const PL_LT: [number, number][] = [[53.95, 23.51], [54.2, 23.1], [54.36, 22.79]];
const PL_BY: [number, number][] = [[53.95, 23.51], [53.5, 23.7], [53.2, 23.9], [52.8, 23.95], [52.6, 23.6], [51.8, 23.65]];
const BY_RU: [number, number][] = [
  [51.8, 31.7], [52.1, 31.78], [52.4, 31.8], [52.8, 32.2], [53.15, 32.75], [53.5, 32.5], [53.8, 32.0], [54.0, 31.8], [54.25, 31.3], [54.6, 31.2],
  [54.85, 30.95], [55.25, 30.85], [55.6, 30.8], [55.85, 30.1], [55.8, 29.2], [55.95, 28.6], [56.17, 28.16],
];
const LV_BY: [number, number][] = [[56.17, 28.16], [55.95, 27.6], [55.8, 27.0], [55.68, 26.62]];
const LT_BY: [number, number][] = [[55.68, 26.62], [55.3, 26.75], [55.1, 26.3], [54.8, 25.8], [54.55, 25.75], [54.3, 25.6], [54.15, 25.35], [54.0, 24.8], [53.9, 24.0], [53.95, 23.51]];
const LT_LV: [number, number][] = [[56.07, 21.06], [56.35, 21.6], [56.4, 22.1], [56.42, 22.9], [56.3, 23.6], [56.15, 24.0], [56.4, 24.5], [56.4, 24.9], [56.05, 25.9], [55.68, 26.62]];
const EE_LV: [number, number][] = [[57.87, 24.36], [58.0, 25.0], [57.92, 25.7], [57.78, 26.03], [57.6, 26.6], [57.52, 27.35]];
const LV_RU: [number, number][] = [[57.52, 27.35], [57.25, 27.7], [56.85, 28.15], [56.4, 28.2], [56.17, 28.16]];
const EE_RU: [number, number][] = [[57.52, 27.35], [57.85, 27.6], [58.3, 27.5], [58.7, 27.55]];
const rev = <T,>(a: T[]) => [...a].reverse();

const KALININGRAD = [[54.45, 19.63], [54.64, 19.9], [54.8, 19.93], [54.95, 19.98], [54.96, 20.5], [55.1, 20.75], ...rev(KAL_LT), ...rev(KAL_PL)] as [number, number][];
const LITUANIE = [[55.28, 20.97], [55.5, 21.05], [55.71, 21.1], [55.92, 21.07], ...LT_LV, ...LT_BY, ...PL_LT.slice(1), ...KAL_LT.slice(1)] as [number, number][];
const BIELORUSSIE = [...PL_BY, ...BY_RU, ...LV_BY, ...LT_BY];
const POLOGNE = [[54.45, 19.63], [54.38, 19.2], [54.35, 18.7], [54.52, 18.55], [54.8, 18.35], [54.76, 17.55], [54.58, 16.86], [54.4, 16.4], [54.3, 16.0], [51.8, 16.0], ...rev(PL_BY), ...PL_LT.slice(1), ...rev(KAL_PL)] as [number, number][];
const LETTONIE = [
  [56.5, 21.0], [56.9, 21.2], [57.39, 21.56], [57.6, 21.9], [57.75, 22.6], [57.5, 22.85], [57.16, 23.22], [56.97, 23.6], [57.03, 24.05], [57.26, 24.41], [57.75, 24.35],
  ...EE_LV, ...LV_RU, ...LV_BY, ...rev(LT_LV),
] as [number, number][];
const ESTONIE = [[57.87, 24.36], [58.38, 24.5], [58.7, 24.3], ...rev(EE_RU), ...rev(EE_LV)] as [number, number][];
const SAAREMAA: [number, number][] = [[58.55, 22.0], [58.6, 22.6], [58.5, 23.1], [58.3, 23.2], [58.2, 22.5], [57.92, 22.06], [58.25, 21.85]];
const RUSSIE = [[58.7, 27.55], [58.7, 34.5], [51.8, 34.5], ...BY_RU, ...rev(LV_RU), ...EE_RU.slice(1)] as [number, number][];
const GOTLAND: [number, number][] = [[57.95, 19.25], [57.75, 18.95], [57.45, 18.95], [57.3, 18.7], [57.1, 18.5], [56.92, 18.15], [57.1, 18.12], [57.4, 18.2], [57.65, 18.3], [57.85, 18.65]];

// Le trajet terrestre : Kaliningrad, la Lituanie par Kaunas et Vilnius, la Biélorussie par Minsk, puis la Russie à Smolensk.
const TRAJET = ([[54.71, 20.51], [54.63, 21.81], [54.64, 22.76], [54.9, 23.9], [54.69, 25.28], [53.9, 27.57], [54.51, 30.42], [54.78, 32.05]] as [number, number][]).map(pt);

// Un masque raster, calculé une fois au chargement : la zone de chaque demi-pixel (remplissage par lignes),
// et sa distance au bord le plus proche (transformée de chanfrein). Le semis ne lit plus que deux tableaux.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: (readonly (readonly [number, number])[])[]) {
  const zone = new Uint8Array(W * H);
  zones.forEach((poly, z) => {
    for (let j = 0; j < H; j++) {
      const y = (j + 0.5) / RES;
      const xs: number[] = [];
      for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
        const [xi, yi] = poly[i];
        const [xk, yk] = poly[k];
        if (yi > y !== yk > y) xs.push(((xk - xi) * (y - yi)) / (yk - yi) + xi);
      }
      xs.sort((a, b) => a - b);
      for (let m = 0; m + 1 < xs.length; m += 2)
        for (let i = Math.max(0, Math.ceil(xs[m] * RES - 0.5)); i < Math.min(W, Math.ceil(xs[m + 1] * RES - 0.5)); i++) zone[j * W + i] = z + 1;
    }
  });
  const bord = new Float32Array(W * H).fill(1e9);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const z = zone[j * W + i];
      if ((i > 0 && zone[j * W + i - 1] !== z) || (i < W - 1 && zone[j * W + i + 1] !== z) || (j > 0 && zone[(j - 1) * W + i] !== z) || (j < H - 1 && zone[(j + 1) * W + i] !== z)) bord[j * W + i] = 0.5;
    }
  const D = Math.SQRT2;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      let v = bord[j * W + i];
      if (i > 0) v = Math.min(v, bord[j * W + i - 1] + 1);
      if (j > 0) {
        v = Math.min(v, bord[(j - 1) * W + i] + 1);
        if (i > 0) v = Math.min(v, bord[(j - 1) * W + i - 1] + D);
        if (i < W - 1) v = Math.min(v, bord[(j - 1) * W + i + 1] + D);
      }
      bord[j * W + i] = v;
    }
  for (let j = H - 1; j >= 0; j--)
    for (let i = W - 1; i >= 0; i--) {
      let v = bord[j * W + i];
      if (i < W - 1) v = Math.min(v, bord[j * W + i + 1] + 1);
      if (j < H - 1) {
        v = Math.min(v, bord[(j + 1) * W + i] + 1);
        if (i < W - 1) v = Math.min(v, bord[(j + 1) * W + i + 1] + D);
        if (i > 0) v = Math.min(v, bord[(j + 1) * W + i - 1] + D);
      }
      bord[j * W + i] = v;
    }
  const cellule = (x: number, y: number) => Math.min(H - 1, Math.max(0, Math.floor(y * RES))) * W + Math.min(W - 1, Math.max(0, Math.floor(x * RES)));
  return { zone: (x: number, y: number) => zone[cellule(x, y)], bord: (x: number, y: number) => bord[cellule(x, y)] / RES };
}

// 1 la Russie, 2 Kaliningrad, 3 la Lituanie, 4 la Biélorussie, 5 à 9 le décor ; 0 la mer.
const CARTE = aLaDemande(() => raster([RUSSIE, KALININGRAD, LITUANIE, BIELORUSSIE, POLOGNE, LETTONIE, ESTONIE, SAAREMAA, GOTLAND].map((p) => p.map(pt))));

const ETIQ_RUSSIE = [282, 31, 340, 49];
const libre = (x: number, y: number) => { const [a, b, c, d] = ETIQ_RUSSIE; return x < a || x > c || y < b || y > d; };

/** Une terre : un bord serré, un dedans clairsemé. */
function terre(P: Pinceau, zones: number[], bord: Couleur, plein: Couleur, fond: number, d = 1.5) {
  P.semer((x, y) => x > 3 && x < 357 && y > 3 && y < 237 && zones.includes(CARTE().zone(x, y)) && libre(x, y), [3, 3, 357, 237], {
    d,
    r: (x, y) => (CARTE().bord(x, y) < 1.3 ? 0.8 : 0.62),
    c: (x, y) => (CARTE().bord(x, y) < 1.3 ? bord : plein),
    proba: (x, y) => (CARTE().bord(x, y) < 1.3 ? 1 : fond),
    t: (x) => (0.35 * x) / 360,
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : la Pologne, la Lettonie, l'Estonie, Gotland.
  terre(P, [5, 6, 7, 8, 9], "gris", "pale", 0.12, 1.9);
  // La Russie.
  P.etape("souffle");
  terre(P, [1], "encre", "encre", 0.14);
  P.texte(311, 40, "Russie", { police: "sans", gras: true, taille: 15, c: "encre" });
  // La Lituanie, puis la Biélorussie : les deux pays entre elles.
  P.etape("goutte");
  terre(P, [3], "gris", "gris", 0.22);
  P.etape("goutte");
  terre(P, [4], "gris", "gris", 0.22);
  // L'exclave, et le trajet qui la relie au reste de la Russie.
  P.etape("carillon");
  terre(P, [2], "rose", "rose", 0.45, 1.2);
  let s = 0;
  const total = TRAJET.slice(1).reduce((t, q, k) => t + Math.hypot(q[0] - TRAJET[k][0], q[1] - TRAJET[k][1]), 0);
  for (let k = 1; k < TRAJET.length; k++) {
    const [a, b] = [TRAJET[k - 1], TRAJET[k]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let u = 0; u < L; u += 3.2) P.point(a[0] + ((b[0] - a[0]) * u) / L, a[1] + ((b[1] - a[1]) * u) / L, 1, "rose", 0.1 + (0.5 * (s + u)) / total);
    s += L;
  }
  const fin = TRAJET[TRAJET.length - 1];
  P.bille(fin[0], fin[1], 3.2, "rose", 0.6);
  P.texte(12, 110, "Kaliningrad", { police: "sans", gras: true, taille: 13, c: "rose", aligne: "left" });
};

// L'exclave bat ; une lueur file le long du trajet, de Kaliningrad vers la Russie.
const KAL_CENTRE = pt([54.7, 21.2]);
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  if (CARTE().zone(p.x, p.y) === 2 && Math.hypot(p.x - TRAJET[0][0], p.y - TRAJET[0][1]) > 2) {
    const k = 0.02 * Math.max(0, Math.sin(t * 2.2));
    return [(p.x - KAL_CENTRE[0]) * k, (p.y - KAL_CENTRE[1]) * k, 1, 1];
  }
  const u = p.x - (((t * 80) % 330) + 50);
  return [0, 0, 1 + 0.9 * Math.exp(-(u * u) / 200), 1];
};
