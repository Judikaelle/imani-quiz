/* 12c7e012-ebec-4ef3-8dd5-9254358c206d — Tallinn est la capitale de quel pays ? → Estonie. Le golfe de Finlande : la côte finlandaise en retrait, l'Estonie qui se pose en face, Helsinki sur l'autre rive ; au carillon, Tallinn s'allume, et une ligne traverse le golfe jusqu'à Helsinki, droit au nord. */
import { aLaDemande, dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "estonietallinn";

// Projection simple : x suit la longitude × cos(59°), y suit −latitude.
const S = 66, COS = Math.cos((59 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon - 25) * COS * S, 120 - (lat - 58.9) * S];
const carte = (pts: [number, number][]) => pts.map(pt);

// La frontière orientale : la Narva, puis le milieu du lac Peïpous, puis le Setomaa (latitude, longitude), du nord au sud.
const EST: [number, number][] = [
  [59.46, 28.04], [59.38, 28.19], [59.2, 28.0], [59.0, 27.75], [58.8, 27.55], [58.55, 27.45], [58.3, 27.5], [58.05, 27.6], [57.88, 27.8],
  [57.75, 27.8], [57.55, 27.55], [57.52, 27.35],
];
// L'Estonie continentale, de mémoire : la côte nord, la frontière de l'est, celle de la Lettonie, puis la côte ouest.
const ESTONIE = carte([
  [59.35, 24.05], [59.45, 24.4], [59.44, 24.75], [59.55, 24.85], [59.5, 25.4], [59.6, 25.9], [59.5, 26.5], [59.45, 27.2],
  ...EST,
  [57.6, 26.6], [57.78, 26.03], [57.9, 25.6], [58.08, 25.2], [57.87, 24.36],
  [58.07, 24.49], [58.38, 24.5], [58.3, 23.75], [58.57, 23.51], [58.94, 23.54], [59.2, 23.5],
]);
// Les deux grandes îles, Saaremaa et Hiiumaa.
const SAAREMAA = carte([[58.6, 22.0], [58.65, 22.6], [58.6, 23.3], [58.4, 23.2], [58.25, 22.7], [58.05, 22.3], [57.91, 22.05], [58.1, 22.0], [58.3, 21.85]]);
const HIIUMAA = carte([[59.05, 22.45], [59.08, 22.8], [58.9, 23.05], [58.75, 22.75], [58.7, 22.35], [58.92, 22.05]]);
// La côte finlandaise, de Hanko vers l'est, refermée au nord hors du cadre.
const FINLANDE = carte([
  [59.82, 22.95], [59.9, 23.25], [59.97, 23.43], [60.0, 23.9], [59.98, 24.42], [60.1, 24.65], [60.15, 24.95], [60.2, 25.25], [60.25, 25.65],
  [60.35, 26.2], [60.42, 26.6], [60.47, 26.95], [60.55, 27.4], [60.6, 27.8], [60.55, 28.5], [60.3, 29.2], [61.5, 29.2], [61.5, 21.5], [60.2, 21.5],
]);
// La Russie à l'est et la Lettonie au sud : un seul fond, coupé au bord du cadre.
const VOISINS = carte([
  [57.87, 24.36], [58.08, 25.2], [57.9, 25.6], [57.78, 26.03], [57.6, 26.6], ...[...EST].reverse(),
  [59.62, 28.3], [59.72, 28.15], [59.85, 28.7], [59.88, 29.3], [59.9, 30.0], [56.8, 30.0], [56.8, 24.4], [57.4, 24.4],
]);
// Le lac Peïpous, partagé par la frontière.
const PEIPOUS = carte([
  [59.0, 27.2], [58.99, 27.78], [58.85, 27.9], [58.65, 27.7], [58.45, 27.6], [58.25, 27.62], [58.05, 27.78], [57.88, 27.92], [57.86, 27.75],
  [58.05, 27.5], [58.3, 27.4], [58.55, 27.2], [58.7, 27.1], [58.86, 26.98],
]);

const HELSINKI = pt([60.17, 24.94]), TALLINN = pt([59.44, 24.75]);
// Quatre-vingts kilomètres d'une rive à l'autre, dit l'information : la carte doit les tenir.
const KM = (() => {
  const r = Math.PI / 180, [a, b] = [60.17 * r, 59.44 * r];
  return 6371 * Math.acos(Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos((24.94 - 24.75) * r));
})();
if (Math.abs(KM - 80) > 5) throw new Error(`estonietallinn : Helsinki–Tallinn fait ${KM.toFixed(0)} km sur la carte`);

// Un masque raster, calculé une fois au chargement : la zone de chaque demi-pixel (remplissage par lignes),
// et sa distance au bord le plus proche (transformée de chanfrein). Le semis ne lit plus que deux tableaux.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: [readonly (readonly [number, number])[], number][]) {
  const zone = new Uint8Array(W * H);
  for (const [poly, z] of zones) {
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
        for (let i = Math.max(0, Math.ceil(xs[m] * RES - 0.5)); i < Math.min(W, Math.ceil(xs[m + 1] * RES - 0.5)); i++) zone[j * W + i] = z;
    }
  }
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
// 1 l'Estonie, 2 la Finlande et les voisins, 3 le lac, 0 la mer.
const CARTE = aLaDemande(() => raster([[FINLANDE, 2], [VOISINS, 2], [ESTONIE, 1], [SAAREMAA, 1], [HIIUMAA, 1], [PEIPOUS, 3]]));

// La carte s'efface vers les bords du cadre.
const lisse = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const fondu = (x: number, y: number) => lisse(4, 24, x) * lisse(356, 336, x) * lisse(4, 22, y) * lisse(236, 216, y);

// Les deux étiquettes, que la terre laisse libres : Helsinki dans le golfe, Tallinn sur sa rive.
const ETIQ_H: [number, number] = [HELSINKI[0] + 8, HELSINKI[1] + 13];
const ETIQ_T: [number, number] = [TALLINN[0] + 10, TALLINN[1] + 15];
const libre = (x: number, y: number) =>
  !(x > ETIQ_H[0] - 3 && x < ETIQ_H[0] + 62 && Math.abs(y - ETIQ_H[1]) < 8) &&
  !(x > ETIQ_T[0] - 3 && x < ETIQ_T[0] + 58 && Math.abs(y - ETIQ_T[1]) < 9) &&
  dist(x, y, TALLINN[0], TALLINN[1]) > 7;

/** Une terre : serrée le long de ses côtes et frontières, clairsemée dedans. */
function terre(P: Pinceau, z: number, c: "encre" | "gris" | "bleu", fond: number) {
  P.semer((x, y) => CARTE().zone(x, y) === z && libre(x, y), [2, 2, 358, 238], {
    d: 1.6,
    r: 0.7,
    c,
    proba: (x, y) => (fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 2.2)) * fondu(x, y),
    t: (x) => (0.3 * x) / 360,
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : la Finlande au nord, la Russie et la Lettonie, le lac Peïpous.
  terre(P, 2, "gris", 0.03);
  terre(P, 3, "bleu", 0.3);
  // L'Estonie.
  P.etape("souffle");
  terre(P, 1, "encre", 0.08);
  // Helsinki, sur l'autre rive.
  P.etape("goutte");
  P.bille(HELSINKI[0], HELSINKI[1], 4.5, "encre", 0);
  P.texte(ETIQ_H[0], ETIQ_H[1], "Helsinki", { police: "sans", gras: true, taille: 13, c: "encre", aligne: "left" });
  // Tallinn, en face : quatre-vingts kilomètres de mer entre les deux.
  P.etape("carillon");
  P.bille(TALLINN[0], TALLINN[1], 5.5, "rose", 0);
  const n = 16;
  for (let k = 1; k < n; k++) {
    const u = k / n;
    P.point(TALLINN[0] + (HELSINKI[0] - TALLINN[0]) * u, TALLINN[1] + (HELSINKI[1] - TALLINN[1]) * u, 1.1, "rose", 0.25 * u);
  }
  P.texte(ETIQ_T[0], ETIQ_T[1], "Tallinn", { police: "sans", gras: true, taille: 16, c: "rose", aligne: "left" });
};

// Une lueur traverse le golfe, de Tallinn à Helsinki et retour ; Tallinn bat doucement.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  if (dist(p.x, p.y, TALLINN[0], TALLINN[1]) < 6.5) return [0, 0, 1 + 0.22 * Math.max(0, Math.sin(t * 2.4)), 1];
  const L = dist(HELSINKI[0], HELSINKI[1], TALLINN[0], TALLINN[1]);
  const u = dist(p.x, p.y, TALLINN[0], TALLINN[1]) / L - (0.5 - 0.5 * Math.cos(t * 1.4));
  return [0, 0, 1 + 0.9 * Math.exp(-(u * u) / 0.01), 1];
};
