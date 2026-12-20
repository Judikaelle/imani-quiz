/* 106d4de9-7498-4bee-87db-4dbc075f706e — Lequel de ces pays n'est pas membre du G20 ? → Égypte. La carte de l'Afrique : un seul de ses pays est membre du G20, l'Afrique du Sud, qui s'emplit tout au sud ; au carillon, l'Égypte, au nord, ne reçoit qu'un contour vide. */
import { aLaDemande, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "g20egypte";

// Projection simple : x suit la longitude, y suit −latitude (le continent est à cheval sur l'équateur) ; 2,9 unités par degré.
const K = 2.9;
const pr = (lat: number, lon: number): [number, number] => [30 + (lon + 17.6) * K, 15 + (37.5 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(([lat, lon]) => pr(lat, lon));

// L'Afrique, de mémoire, en (latitude, longitude) : de Tanger, vers l'est par la Méditerranée, puis la mer Rouge,
// la corne, la côte de l'océan Indien, le Cap, et l'Atlantique pour remonter.
const AFRIQUE = carte([
  [35.8, -5.8], [35.3, -2.9], [35.7, -0.6], [36.5, 1.3], [36.8, 3.0], [36.75, 5.1], [37.0, 6.5], [36.9, 7.8], [37.35, 9.75], [37.08, 11.05],
  [36.4, 10.6], [35.8, 10.65], [35.25, 11.1], [34.7, 10.8], [33.9, 10.1], [33.7, 11.0], [33.15, 11.6], [32.9, 13.2], [32.4, 15.1],
  [31.2, 16.6], [30.3, 19.2], [30.5, 19.9], [32.1, 20.1], [32.9, 21.7], [32.8, 22.6], [32.1, 24.0], [31.6, 25.2], [31.35, 27.25],
  [30.83, 28.95], [31.2, 29.9], [31.5, 31.0], [31.25, 32.3], [29.95, 32.55], [28.35, 33.1], [27.2, 33.8], [26.1, 34.28], [25.07, 34.9],
  [23.95, 35.48], [22.0, 36.87], [19.6, 37.2], [18.0, 38.5], [15.6, 39.45], [14.5, 40.8], [13.0, 42.7], [12.5, 43.3], [11.6, 43.1],
  [10.4, 45.0], [11.3, 49.2], [11.8, 51.25], [10.4, 51.4], [8.0, 49.8], [5.35, 48.5], [2.0, 45.3], [-0.35, 42.5], [-2.3, 40.9],
  [-4.05, 39.7], [-6.8, 39.3], [-10.7, 40.5], [-15.0, 40.7], [-17.9, 36.9], [-19.8, 34.85], [-21.5, 35.3], [-23.9, 35.5], [-25.0, 33.5],
  [-26.0, 32.6], [-26.87, 32.89], [-28.8, 32.1], [-29.9, 31.0], [-31.6, 29.5], [-33.0, 27.9], [-34.0, 25.6], [-34.2, 22.1], [-34.83, 20.0],
  [-34.35, 18.5], [-33.9, 18.4], [-33.0, 17.95], [-32.1, 18.3], [-30.3, 17.27], [-28.6, 16.45], [-26.6, 15.15], [-22.95, 14.5],
  [-18.4, 12.0], [-15.2, 12.15], [-12.6, 13.4], [-8.8, 13.2], [-6.0, 12.3], [-4.8, 11.85], [-3.4, 10.65], [-0.6, 8.7], [0.4, 9.45],
  [2.5, 9.8], [3.9, 9.6], [4.9, 8.3], [4.3, 6.1], [6.0, 4.5], [6.45, 3.4], [6.2, 1.2], [5.55, -0.2], [4.75, -2.1], [5.3, -4.0],
  [4.35, -7.7], [6.3, -10.8], [8.5, -13.2], [9.5, -13.7], [11.9, -15.6], [13.45, -16.7], [14.7, -17.5], [16.0, -16.5], [18.1, -16.0],
  [20.8, -17.05], [23.7, -15.9], [26.1, -14.5], [27.9, -12.9], [30.4, -9.6], [32.3, -9.25], [33.6, -7.6], [34.0, -6.8],
]);
const MADAGASCAR = carte([
  [-12.0, 49.3], [-15.5, 50.4], [-18.15, 49.4], [-22.0, 48.0], [-25.03, 46.98], [-25.6, 45.15], [-23.35, 43.65], [-21.5, 43.4],
  [-18.06, 44.03], [-16.2, 44.6], [-15.7, 46.3], [-13.5, 48.0],
]);
// L'Égypte : la côte, le Sinaï, la mer Rouge, le 22e parallèle et le 25e méridien.
const EGYPTE = carte([
  [31.57, 25.15], [31.35, 27.24], [30.83, 28.95], [31.2, 29.9], [31.5, 31.0], [31.25, 32.3], [31.13, 33.8], [31.3, 34.25], [29.49, 34.9],
  [28.97, 34.65], [28.5, 34.5], [27.73, 34.25], [28.24, 33.62], [29.05, 33.1], [29.6, 32.7], [29.97, 32.55], [29.6, 32.35],
  [29.1, 32.65], [28.35, 33.08], [27.6, 33.6], [27.2, 33.8], [26.1, 34.28], [25.07, 34.9], [23.95, 35.48], [22.0, 36.87], [22, 25],
]);
// L'Afrique du Sud : la côte, du Mozambique à l'embouchure de l'Orange, puis l'Orange, le 20e méridien, le Molopo et le Limpopo.
const AFRIQUE_DU_SUD = carte([
  [-26.87, 32.89], [-28.8, 32.1], [-29.9, 31.0], [-31.6, 29.5], [-33.0, 27.9], [-34.0, 25.6], [-34.2, 22.1], [-34.83, 20.0], [-34.35, 18.5],
  [-33.9, 18.4], [-33.0, 17.95], [-32.1, 18.3], [-30.3, 17.27], [-28.6, 16.45], [-28.77, 17.62], [-28.75, 19.3], [-28.4, 20.0],
  [-24.75, 20.0], [-25.8, 22.8], [-25.75, 25.6], [-24.6, 26.0], [-23.5, 27.0], [-22.6, 28.2], [-22.2, 29.4], [-22.15, 30.0], [-22.4, 31.3],
  [-25.4, 31.95],
]);
const centre = (pts: [number, number][]) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
const [SX, SY] = centre(AFRIQUE_DU_SUD), [EX, EY] = centre(EGYPTE);
/**
 * Un masque raster de polygones, au demi-pixel, rempli une fois par lignes de balayage (une île dans une mer s'y retranche), et la distance de chaque case
 * au bord le plus proche (transformée de chanfrein) : semer ne lit plus que deux tableaux.
 */
function raster(polys: [number, number][][], [x0, y0, x1, y1]: [number, number, number, number]) {
  const R = 2, w = (x1 - x0) * R, h = (y1 - y0) * R;
  const zone = new Uint8Array(w * h);
  for (const pts of polys)
    for (let j = 0; j < h; j++) {
      const y = y0 + (j + 0.5) / R;
      const coupes: number[] = [];
      for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
        const [xi, yi] = pts[i], [xk, yk] = pts[k];
        if (yi > y !== yk > y) coupes.push(xi + ((y - yi) * (xk - xi)) / (yk - yi));
      }
      coupes.sort((a, b) => a - b);
      for (let c = 0; c + 1 < coupes.length; c += 2) {
        const a = Math.max(0, Math.ceil((coupes[c] - x0) * R - 0.5)), b = Math.min(w - 1, Math.floor((coupes[c + 1] - x0) * R - 0.5));
        for (let i = a; i <= b; i++) zone[j * w + i] ^= 1;
      }
    }
  const bord = new Float32Array(w * h).fill(1e9);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const z = zone[j * w + i];
      if ((i > 0 && zone[j * w + i - 1] !== z) || (i < w - 1 && zone[j * w + i + 1] !== z) || (j > 0 && zone[(j - 1) * w + i] !== z) || (j < h - 1 && zone[(j + 1) * w + i] !== z)) bord[j * w + i] = 0.5;
    }
  const D = Math.SQRT2;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let v = bord[j * w + i];
      if (i > 0) v = Math.min(v, bord[j * w + i - 1] + 1);
      if (j > 0) {
        v = Math.min(v, bord[(j - 1) * w + i] + 1);
        if (i > 0) v = Math.min(v, bord[(j - 1) * w + i - 1] + D);
        if (i < w - 1) v = Math.min(v, bord[(j - 1) * w + i + 1] + D);
      }
      bord[j * w + i] = v;
    }
  for (let j = h - 1; j >= 0; j--)
    for (let i = w - 1; i >= 0; i--) {
      let v = bord[j * w + i];
      if (i < w - 1) v = Math.min(v, bord[j * w + i + 1] + 1);
      if (j < h - 1) {
        v = Math.min(v, bord[(j + 1) * w + i] + 1);
        if (i < w - 1) v = Math.min(v, bord[(j + 1) * w + i + 1] + D);
        if (i > 0) v = Math.min(v, bord[(j + 1) * w + i - 1] + D);
      }
      bord[j * w + i] = v;
    }
  const cellule = (x: number, y: number) => {
    const i = Math.floor((x - x0) * R), j = Math.floor((y - y0) * R);
    return i >= 0 && j >= 0 && i < w && j < h ? j * w + i : -1;
  };
  return {
    dans: (x: number, y: number) => {
      const c = cellule(x, y);
      return c >= 0 && zone[c] === 1;
    },
    bord: (x: number, y: number) => {
      const c = cellule(x, y);
      return c >= 0 ? bord[c] / R : 0;
    },
  };
}
const CONTINENT = aLaDemande(() => raster([AFRIQUE, MADAGASCAR], [26, 10, 240, 230]));
const SUD = aLaDemande(() => raster([AFRIQUE_DU_SUD], [26, 10, 240, 230]));

export const dessin: Dessin = (P) => {
  // Le décor : l'Afrique et Madagascar, un bord gris, un dedans pâle et clairsemé.
  P.semer(CONTINENT().dans, [26, 10, 240, 230], {
    d: 1.9,
    r: (x, y) => (CONTINENT().bord(x, y) < 1.4 ? 0.7 : 0.6),
    c: (x, y) => (CONTINENT().bord(x, y) < 1.4 ? "gris" : "pale"),
    proba: (x, y) => (CONTINENT().bord(x, y) < 1.4 ? 1 : SUD().dans(x, y) ? 0 : 0.28),
  });
  // L'Afrique du Sud, seul pays d'Afrique membre du G20.
  P.etape("souffle");
  P.trace(AFRIQUE_DU_SUD, { ferme: true, pas: 1.2, r: 0.8, c: "encre", t0: 0, t1: 0.2 });
  P.semer(SUD().dans, [26, 10, 240, 230], { d: 1.3, r: 0.75, c: "encre", proba: (x, y) => 0.5 + 0.5 * Math.exp(-SUD().bord(x, y) / 2) });
  P.texte(SX + 40, SY + 8, "Afrique du Sud", { aligne: "left", police: "sans", gras: true, taille: 14, c: "encre" });
  // L'Égypte n'en est pas : un contour vide.
  P.etape("carillon");
  P.trace(EGYPTE, { ferme: true, pas: 1.3, r: 0.9, c: "rose", t0: 0, t1: 0.3 });
  P.texte(EX + 30, EY - 4, "Égypte", { aligne: "left", police: "sans", gras: true, taille: 18, c: "rose" });
};

// L'Afrique du Sud bat doucement ; une lueur fait le tour du contour vide de l'Égypte.
export const vie: Vie = vies.selon(
  [(p) => p.e === 1, vies.respire(SX, SY, { ampl: 0.04, v: 2 })],
  [(p) => p.e === 2, vies.lueur(EX, EY, { v: 0.3, ampl: 0.9 })],
);
