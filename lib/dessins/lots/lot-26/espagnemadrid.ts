/* 32ecfcaf-121e-405e-9dff-03d073292da0 — Quelle est la capitale de l'Espagne ? → Madrid. La péninsule Ibérique, le Portugal en retrait ; puis les six grandes routes radiales partent une à une de Madrid vers les côtes et la frontière, et Madrid s'allume au carillon, en plein centre, au kilomètre zéro. */
import { aLaDemande, dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "espagnemadrid";

// Projection simple : x suit la longitude × cos(40°), y suit −latitude.
const S = 25.5, COS = Math.cos((40 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon + 2.6) * COS * S, 120 - (lat - 39.9) * S];
const carte = (pts: [number, number][]) => pts.map(pt);

// La péninsule, de mémoire (latitude, longitude), du cap Finisterre vers l'est, la côte puis la frontière pyrénéenne.
const PENINSULE = carte([
  [43.0, -9.3], [43.2, -9.0], [43.37, -8.4], [43.5, -8.25], [43.7, -7.9], [43.79, -7.69], [43.56, -7.05], [43.55, -6.5], [43.65, -5.85],
  [43.47, -5.1], [43.4, -4.4], [43.46, -3.8], [43.4, -3.3], [43.35, -2.95], [43.4, -2.4], [43.32, -1.98], [43.37, -1.79],
  [43.1, -1.4], [43.0, -0.8], [42.8, -0.2], [42.7, 0.7], [42.5, 1.5], [42.45, 2.2], [42.43, 3.17],
  [42.32, 3.32], [42.0, 3.2], [41.7, 2.85], [41.39, 2.17], [41.2, 1.7], [41.1, 1.2], [40.95, 0.9], [40.7, 0.87], [40.4, 0.45], [40.0, 0.0],
  [39.47, -0.33], [39.1, -0.2], [38.85, 0.1], [38.73, 0.23], [38.5, -0.1], [38.35, -0.48], [38.0, -0.65], [37.63, -0.69], [37.55, -1.0],
  [37.4, -1.55], [37.0, -1.9], [36.72, -2.19], [36.8, -2.5], [36.72, -3.5], [36.72, -4.42], [36.5, -4.9], [36.14, -5.35], [36.01, -5.6],
  [36.2, -6.05], [36.53, -6.29], [36.8, -6.4], [37.1, -6.8], [37.17, -7.4], [37.02, -7.93], [37.1, -8.6], [37.02, -8.99],
  [37.5, -8.8], [37.95, -8.87], [38.42, -9.2], [38.7, -9.3], [38.78, -9.5], [39.36, -9.4], [39.8, -9.05], [40.6, -8.75], [41.15, -8.65],
  [41.87, -8.87], [42.24, -8.8], [42.6, -9.05],
]);
// Le Portugal : sa côte, puis la frontière, du Minho au Guadiana.
const PORTUGAL = carte([
  [41.87, -8.87], [41.15, -8.65], [40.6, -8.75], [39.8, -9.05], [39.36, -9.4], [38.78, -9.5], [38.7, -9.3], [38.42, -9.2], [37.95, -8.87],
  [37.5, -8.8], [37.02, -8.99], [37.1, -8.6], [37.02, -7.93], [37.17, -7.4],
  [37.5, -7.5], [37.9, -7.25], [38.2, -6.95], [38.5, -7.3], [38.88, -7.05], [39.0, -7.0], [39.4, -7.3], [39.66, -7.53], [40.0, -6.95],
  [40.5, -6.85], [41.03, -6.9], [41.55, -6.2], [41.95, -6.55], [41.98, -6.6], [41.95, -7.2], [41.85, -7.6], [41.9, -8.1], [42.11, -8.26],
]);
/** Une île, en ellipse de 20 côtés autour de (latitude, longitude). */
const ile = (lat: number, lon: number, dLon: number, dLat: number) =>
  carte(Array.from({ length: 20 }, (_, k): [number, number] => [lat + dLat * Math.sin((k * Math.PI) / 10), lon + dLon * Math.cos((k * Math.PI) / 10)]));
const BALEARES = [ile(39.62, 2.95, 0.55, 0.33), ile(39.97, 4.1, 0.3, 0.1), ile(38.98, 1.43, 0.2, 0.15)];

const MADRID = pt([40.42, -3.7]);
// Les six routes radiales, de Madrid à leur bout, par leurs grandes villes (latitude, longitude).
const ROUTES = [
  [[41.13, -3.58], [42.34, -3.7], [42.85, -2.67], [43.32, -1.98], [43.34, -1.79]], // A-1, vers Irún
  [[40.63, -3.17], [41.65, -0.88], [41.62, 0.62], [41.39, 2.17]], // A-2, vers Barcelone
  [[40.0, -3.0], [39.49, -1.1], [39.47, -0.38]], // A-3, vers Valence
  [[40.03, -3.6], [38.76, -3.38], [38.09, -3.78], [37.88, -4.78], [37.39, -5.98], [36.68, -6.13], [36.53, -6.29]], // A-4, vers Cadix
  [[39.96, -4.83], [39.46, -5.88], [38.92, -6.34], [38.88, -6.97]], // A-5, vers Badajoz
  [[40.78, -4.41], [41.07, -4.72], [41.52, -5.0], [42.0, -5.68], [42.55, -6.6], [43.01, -7.56], [43.37, -8.4]], // A-6, vers La Corogne
].map((r) => [MADRID, ...carte(r as [number, number][])]);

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
// 1 l'Espagne (avec les Baléares), 2 le Portugal, 0 la mer et la France.
const CARTE = aLaDemande(() => raster([[PENINSULE, 1], ...BALEARES.map((b): [[number, number][], number] => [b, 1]), [PORTUGAL, 2]]));

// Les deux étiquettes, que la terre laisse libres.
const ETIQ_MADRID: [number, number] = [MADRID[0] + 41, MADRID[1] + 37];
const ETIQ_KM: [number, number] = [MADRID[0] + 24, MADRID[1] - 40];
const libre = (x: number, y: number) =>
  !(Math.abs(x - ETIQ_MADRID[0]) < 30 && Math.abs(y - ETIQ_MADRID[1]) < 9) && !(Math.abs(x - ETIQ_KM[0]) < 18 && Math.abs(y - ETIQ_KM[1]) < 8);

/** Une terre : serrée le long de sa côte et de ses frontières, clairsemée dedans. */
function terre(P: Pinceau, z: number, c: "encre" | "gris", fond: number) {
  P.semer((x, y) => CARTE().zone(x, y) === z && libre(x, y), [50, 15, 320, 225], {
    d: 1.6,
    r: 0.7,
    c,
    proba: (x, y) => fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 2.4),
    t: (x) => (0.3 * (x - 50)) / 270,
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : le Portugal, en retrait.
  terre(P, 2, "gris", 0.05);
  // L'Espagne.
  P.etape("souffle");
  terre(P, 1, "encre", 0.07);
  // Les six routes radiales, qui partent toutes de Madrid.
  ROUTES.forEach((r) => {
    P.etape("tic");
    P.trace(r, { pas: 2.4, r: 0.95, c: "rose", t0: 0, t1: 0.3 });
    const [x, y] = r[r.length - 1];
    P.point(x, y, 1.9, "rose", 0.3);
  });
  // Madrid, au kilomètre zéro.
  P.etape("carillon");
  P.bille(MADRID[0], MADRID[1], 5.5, "rose", 0);
  P.texte(ETIQ_MADRID[0], ETIQ_MADRID[1], "Madrid", { police: "sans", gras: true, taille: 16, c: "rose" });
  P.texte(ETIQ_KM[0], ETIQ_KM[1], "km 0", { police: "sans", gras: true, taille: 13, c: "rose" });
};

// Une lueur part de Madrid et file le long des six routes ; Madrid bat doucement.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const d = dist(p.x, p.y, MADRID[0], MADRID[1]);
  if (d < 6.5) return [0, 0, 1 + 0.2 * Math.max(0, Math.sin(t * 2.4)), 1];
  const u = d - ((t * 55) % 190);
  return [0, 0, 1 + 0.9 * Math.exp(-(u * u) / 60), 1];
};
