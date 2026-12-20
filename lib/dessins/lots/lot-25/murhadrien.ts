/* 391b8a10-0bf4-43ca-b3bf-6e59c3453b18 — Quel mur défensif antique, construit par les Romains dans le nord de l'actuelle Angleterre, marquait la frontière face aux tribus calédoniennes ? → Le mur d'Hadrien. La Grande-Bretagne du nord : la province romaine au sud, la Calédonie au nord, et entre les deux, au carillon, le mur qui traverse l'île d'une mer à l'autre, 118 km. */
import { aLaDemande, distSeg, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "murhadrien";

// Projection simple : x suit la longitude × cos(54,3°), y suit −latitude ; 36 unités par degré de latitude.
const K = 36, COS = Math.cos((54.3 * Math.PI) / 180);
const pr = ([lat, lon]: readonly [number, number]): [number, number] => [95 + (lon + 8) * COS * K, 14 + (58.75 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(pr);

// La Grande-Bretagne, de mémoire (latitude, longitude), de Douvres vers l'ouest puis le nord, l'est et le sud.
// Trois points y sont des bouts de frontière : l'embouchure de la Wye, l'estuaire de la Dee, celui de la Sark.
const GB: [number, number][] = [
  [51.13, 1.37], [50.91, 0.98], [50.73, 0.25], [50.82, -0.14], [50.72, -0.79], [50.8, -1.1], [50.75, -1.5], [50.7, -1.9], [50.58, -2.06],
  [50.51, -2.46], [50.72, -2.94], [50.61, -3.41], [50.22, -3.64], [50.36, -4.14], [49.96, -5.2], [50.07, -5.71], [50.21, -5.48], [50.42, -5.08],
  [51.02, -4.53], [51.08, -4.2], [51.25, -3.78], [51.2, -3.4], [51.35, -2.98], [51.5, -2.7], [51.68, -2.45],
  [51.61, -2.66], // la Wye
  [51.55, -2.95], [51.45, -3.16], [51.4, -3.5], [51.6, -3.94], [51.57, -4.32], [51.72, -4.45], [51.6, -4.92], [51.9, -5.31], [52.1, -4.7],
  [52.41, -4.09], [52.54, -4.05], [52.88, -4.4], [52.76, -4.79], [53.0, -4.4], [53.14, -4.32], [53.31, -4.63], [53.42, -4.4], [53.3, -4.05],
  [53.34, -3.87], [53.36, -3.32],
  [53.21, -3.02], // la Dee
  [53.37, -3.18], [53.42, -3.05], [53.55, -3.08], [53.82, -3.06], [54.07, -2.85], [54.1, -3.23], [54.51, -3.64], [54.64, -3.57], [54.87, -3.39],
  [54.95, -3.21],
  [54.98, -3.05], // la Sark
  [55.0, -3.27], [54.87, -3.6], [54.78, -4.07], [54.68, -4.39], [54.85, -4.6], [54.63, -4.86], [55.01, -5.16], [55.46, -4.63], [55.95, -4.76],
  [55.6, -5.35], [55.29, -5.79], [56.0, -5.6], [56.41, -5.47], [56.73, -6.23], [57.0, -5.83], [57.28, -5.71], [57.6, -5.8], [57.9, -5.16],
  [58.3, -5.3], [58.63, -5.0], [58.57, -4.75], [58.6, -3.52], [58.67, -3.38], [58.64, -3.03], [58.44, -3.09], [58.12, -3.65], [57.88, -4.0],
  [57.87, -3.77], [57.48, -4.22], [57.59, -3.87], [57.72, -3.28], [57.68, -2.96], [57.7, -2.0], [57.5, -1.78], [57.15, -2.08], [56.96, -2.2],
  [56.71, -2.46], [56.47, -2.72], [56.46, -2.97], [56.28, -2.58], [56.03, -3.6], [55.98, -3.18], [56.06, -2.72], [56.0, -2.52], [55.92, -2.14],
  [55.81, -2.03], // la frontière, au nord de Berwick
  [55.6, -1.71], [55.33, -1.57], [55.02, -1.42], [54.91, -1.37], [54.69, -1.18], [54.49, -0.61], [54.28, -0.39], [54.12, -0.08], [53.91, -0.16],
  [53.58, 0.11], [53.7, -0.3], [53.57, -0.07], [53.34, 0.26], [53.1, 0.33], [52.83, 0.1], [52.95, 0.49], [52.93, 1.3], [52.6, 1.73], [52.48, 1.76],
  [52.08, 1.58], [51.86, 1.28], [51.79, 1.15], [51.6, 0.95], [51.53, 0.71], [51.48, 0.3], [51.44, 0.76], [51.36, 1.03], [51.37, 1.44], [51.22, 1.4],
];
// Les grandes îles écossaises de l'ouest : Lewis et Harris, Skye, Mull, Islay.
const HEBRIDES: [number, number][][] = [
  [[58.52, -6.26], [58.3, -6.15], [58.0, -6.4], [57.75, -6.75], [57.75, -7.05], [58.0, -7.1], [58.25, -7.05], [58.45, -6.5]],
  [[57.7, -6.3], [57.5, -6.1], [57.27, -5.75], [57.05, -5.95], [57.2, -6.45], [57.45, -6.75], [57.65, -6.6]],
  [[56.62, -6.15], [56.45, -5.7], [56.3, -6.1], [56.32, -6.4], [56.5, -6.35]],
  [[55.92, -6.15], [55.62, -6.08], [55.68, -6.5], [55.88, -6.42]],
];
// L'île d'Irlande, de Malin Head vers l'est ; deux points sont les bouts de la frontière : le lough Foyle et le lough de Carlingford.
const IRLANDE: [number, number][] = [
  [55.38, -7.37], [55.27, -7.05], [55.2, -7.0], [55.1, -7.18],
  [55.05, -7.27], // le Foyle
  [55.09, -7.08], [55.19, -6.95], [55.2, -6.65], [55.23, -6.15], [55.05, -5.97], [54.86, -5.8], [54.77, -5.69], [54.63, -5.9], [54.67, -5.67],
  [54.64, -5.53], [54.32, -5.45], [54.22, -5.66], [54.21, -5.89], [54.05, -6.0], [54.09, -6.2],
  [54.11, -6.29], // Carlingford
  [54.03, -6.13], [53.98, -6.35], [53.79, -6.22], [53.58, -6.1], [53.38, -6.06], [53.33, -6.22], [53.27, -6.1], [52.96, -5.99], [52.79, -6.14],
  [52.56, -6.19], [52.33, -6.38], [52.17, -6.36], [52.12, -6.93], [52.08, -7.6], [51.94, -7.84], [51.8, -8.25], [51.6, -8.53], [51.53, -8.95],
  [51.45, -9.82], [51.6, -10.2], [51.85, -9.8], [51.78, -10.33], [51.92, -10.35], [52.1, -9.85], [52.1, -10.46], [52.27, -10.2], [52.27, -9.85],
  [52.42, -9.94], [52.56, -9.93], [52.85, -9.44], [52.95, -9.47], [53.15, -9.27], [53.25, -9.0], [53.24, -9.3], [53.4, -10.2], [53.6, -9.9],
  [53.95, -10.2], [54.3, -10.0], [54.33, -9.35], [54.22, -9.2], [54.3, -8.6], [54.47, -8.45], [54.48, -8.28], [54.65, -8.1], [54.63, -8.7],
  [54.85, -8.5], [54.98, -8.5], [55.15, -8.28], [55.22, -7.98], [55.27, -7.63], [55.05, -7.55], [55.28, -7.52],
];
// Le mur, de Wallsend sur la Tyne à Bowness sur le Solway, par Chollerford, Housesteads, Birdoswald et Carlisle.
const COURS: [number, number][] = [
  [54.99, -1.53], [54.97, -1.61], [54.99, -1.79], [55.03, -2.12], [55.01, -2.33], [54.98, -2.53], [54.99, -2.6], [54.9, -2.93], [54.92, -3.05], [54.94, -3.19],
];
// Sa longueur, en kilomètres : l'information dit environ 118.
const KM = COURS.slice(1).reduce((s, [la, lo], k) => {
  const [la0, lo0] = COURS[k];
  return s + 111.2 * Math.hypot(la - la0, (lo - lo0) * Math.cos((((la + la0) / 2) * Math.PI) / 180));
}, 0);
if (KM < 108 || KM > 125) throw new Error(`murhadrien : le mur fait ${KM.toFixed(0)} km sur la carte`);
const MUR = carte(COURS);
// La limite, prolongée en mer : à l'est au large de la Tyne, à l'ouest le long du Solway, que la Calédonie borde au nord.
const LIMITE = carte([[55.0, -1.0], ...COURS, [54.75, -3.75], [54.4, -4.2], [54.4, -9]]);
const auNord = (x: number, y: number) => {
  for (let k = 1; k < LIMITE.length; k++) {
    const [a, b] = [LIMITE[k - 1], LIMITE[k]];
    if (x <= a[0] && x >= b[0]) return y < a[1] + ((b[1] - a[1]) * (a[0] - x)) / (a[0] - b[0] || 1);
  }
  return y < LIMITE[0][1];
};

// Un masque raster, calculé une fois : la zone de chaque demi-pixel (remplissage par lignes de balayage),
// et sa distance au changement de zone le plus proche (transformée de chanfrein).
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: [[number, number][], number][]) {
  const zone = new Uint8Array(W * H);
  zones.forEach(([poly, z]) => {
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
// 1 la Grande-Bretagne, 2 l'Irlande ; 0 la mer.
const CARTE = aLaDemande(() => raster([
  [carte(GB), 1],
  ...HEBRIDES.map((ile): [[number, number][], number] => [carte(ile), 1]),
  [carte(IRLANDE), 2],
]));

// La carte s'efface vers le bas : seul le nord de l'île compte.
const fondu = (y: number) => Math.max(0, Math.min(1, (232 - y) / 26));
/** Une terre : serrée le long de sa côte, clairsemée dedans. */
function terre(P: Pinceau, dedans: (x: number, y: number) => boolean, bord: Couleur, creux: Couleur, fond: number, t: (x: number, y: number) => number) {
  P.semer((x, y) => dedans(x, y) && CARTE().bord(x, y) >= 0.6, [4, 4, 356, 236], {
    d: 1.3,
    r: (x, y) => (CARTE().bord(x, y) < 2.2 ? 0.8 : 0.6),
    c: (x, y) => (CARTE().bord(x, y) < 2.2 ? bord : creux),
    proba: (x, y) => (fond + (1 - fond) * Math.exp(-(CARTE().bord(x, y) - 0.6) / 1.6)) * fondu(y),
    t,
  });
}

export const dessin: Dessin = (P) => {
  if (!CARTE().zone(...MUR[0]) || !CARTE().zone(...MUR[MUR.length - 1])) throw new Error("murhadrien : un bout du mur tombe en mer");
  // Le décor : la Calédonie, au nord, et l'Irlande.
  terre(P, (x, y) => CARTE().zone(x, y) === 1 && auNord(x, y), "gris", "pale", 0.14, () => 0);
  terre(P, (x, y) => CARTE().zone(x, y) === 2, "pale", "pale", 0.08, () => 0);
  // La province romaine de Bretagne, qui monte jusqu'au mur.
  P.etape("souffle");
  terre(P, (x, y) => CARTE().zone(x, y) === 1 && !auNord(x, y), "orange", "orange", 0.1, (_x, y) => (0.35 * (240 - y)) / 100);
  // Le mur, d'une mer à l'autre.
  P.etape("carillon");
  const [x0, x1] = [MUR[MUR.length - 1][0] - 3, MUR[0][0] + 3];
  const pres = (x: number, y: number) => {
    let m = Infinity;
    for (let k = 1; k < MUR.length; k++) m = Math.min(m, distSeg(x, y, MUR[k - 1], MUR[k]));
    return m;
  };
  P.semer((x, y) => pres(x, y) <= 1.9, [x0, Math.min(...MUR.map((p) => p[1])) - 3, x1, Math.max(...MUR.map((p) => p[1])) + 3], {
    d: 0.95,
    r: 0.72,
    c: "encre",
    t: (x) => (0.4 * (x1 - x)) / (x1 - x0),
  });
  P.texte(MUR[0][0] + 14, MUR[0][1] - 10, "118 km", { police: "sans", gras: true, taille: 16, c: "rose", aligne: "left" });
};

// Une sentinelle fait sa ronde : une lueur court le long du mur, d'un bout à l'autre et retour.
const [EST, OUEST] = [MUR[0][0], MUR[MUR.length - 1][0]];
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "encre") return [0, 0, 1, 1];
  const u = OUEST + (EST - OUEST) * (0.5 - 0.5 * Math.cos(t * 0.9));
  return [0, 0, 1 + 0.7 * Math.exp(-((p.x - u) ** 2) / 18), 1];
};
