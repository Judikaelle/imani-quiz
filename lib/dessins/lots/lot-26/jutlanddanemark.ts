/* f001427d-ea80-4fcc-858f-89f9ab016df4 — Quel pays d'Europe du Nord est constitué de la péninsule du Jutland et de centaines d'îles ? → Le Danemark. La péninsule du Jutland pend sous la Suède, une poussière d'îles se pose à l'est, et au carillon Seeland, la plus vaste, s'allume avec Copenhague. */
import { aLaDemande, proche, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "jutlanddanemark";

// Projection simple : x suit la longitude × cos(56°), y suit −latitude ; 60 unités par degré de latitude.
const K = 60, COS = Math.cos((56 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon - 11.6) * COS * K, 120 - (lat - 56.1) * K];

// Les côtes, de mémoire, en (latitude, longitude).
const JUTLAND: [number, number][] = [
  [57.74, 10.64], [57.59, 9.96], [57.37, 9.71], [57.12, 8.6], [56.77, 8.23], [56.55, 8.12], [56.1, 8.12], [55.75, 8.17], [55.56, 8.07], [55.47, 8.45],
  [55.25, 8.65], [54.91, 8.65], [54.85, 9.0], [54.82, 9.42], [54.92, 9.6], [55.05, 9.5], [55.25, 9.55], [55.49, 9.6], [55.56, 9.75], [55.71, 10.02],
  [56.0, 10.25], [56.15, 10.22], [56.2, 10.6], [56.41, 10.92], [56.5, 10.75], [56.6, 10.35], [56.75, 10.3], [56.95, 10.3], [57.15, 10.45], [57.44, 10.54],
  [57.6, 10.58],
];
const SEELAND: [number, number][] = [
  [55.68, 12.62], [55.77, 12.6], [55.96, 12.54], [56.04, 12.61], [56.09, 12.46], [56.12, 12.31], [56.05, 12.07], [55.97, 11.85], [55.95, 11.67],
  [55.97, 11.4], [55.98, 11.28], [55.93, 11.4], [55.8, 11.4], [55.73, 11.3], [55.73, 10.88], [55.66, 11.05], [55.5, 11.15], [55.33, 11.14], [55.22, 11.27],
  [55.18, 11.65], [55.05, 11.75], [55.0, 11.9], [55.08, 12.05], [55.22, 12.17], [55.28, 12.45], [55.46, 12.18], [55.6, 12.36], [55.6, 12.6], [55.62, 12.66],
];
const FIONIE: [number, number][] = [[55.57, 10.09], [55.52, 9.73], [55.27, 9.88], [55.1, 10.24], [55.06, 10.61], [55.25, 10.8], [55.32, 10.79], [55.45, 10.66], [55.62, 10.62], [55.5, 10.3]];
const ILES: [number, number][][] = [
  FIONIE,
  [[54.85, 11.0], [54.95, 11.2], [54.92, 11.45], [54.85, 11.65], [54.83, 11.85], [54.7, 11.85], [54.65, 11.4], [54.73, 11.1]], // Lolland
  [[54.95, 11.92], [54.88, 12.15], [54.75, 12.05], [54.56, 11.94], [54.7, 11.88], [54.82, 11.88]], // Falster
  [[55.03, 12.15], [55.03, 12.4], [54.98, 12.55], [54.95, 12.45], [54.97, 12.2]], // Møn
  [[55.3, 14.77], [55.25, 15.1], [55.0, 15.08], [55.05, 14.7], [55.2, 14.7]], // Bornholm
  [[55.15, 10.82], [55.05, 10.93], [54.85, 10.85], [54.73, 10.73], [54.8, 10.7], [55.0, 10.72], [55.1, 10.75]], // Langeland
  [[54.95, 10.2], [54.9, 10.4], [54.84, 10.55], [54.82, 10.48], [54.88, 10.3]], // Ærø
  [[55.12, 9.78], [55.06, 9.95], [54.97, 10.05], [54.86, 9.95], [54.9, 9.8], [55.0, 9.72]], // Als
  [[55.98, 10.57], [55.9, 10.64], [55.78, 10.66], [55.74, 10.57], [55.85, 10.55]], // Samsø
  [[57.3, 10.9], [57.32, 11.1], [57.25, 11.2], [57.2, 11.0]], // Læsø
  [[56.72, 11.5], [56.73, 11.65], [56.69, 11.62], [56.69, 11.5]], // Anholt
  [[55.45, 8.38], [55.42, 8.45], [55.3, 8.42], [55.35, 8.36]], // Fanø
  [[55.2, 8.5], [55.17, 8.58], [55.06, 8.58], [55.08, 8.5]], // Rømø
  [[55.03, 10.58], [55.0, 10.66], [54.95, 10.62], [54.97, 10.55]], // Tåsinge
];
// Les petites îles, en (latitude, longitude, rayon en unités).
const ILOTS: [number, number, number][] = [
  [55.03, 10.27, 1.8], [55.04, 10.15, 1.4], [54.98, 10.43, 1.2], [54.9, 10.62, 1.2], [55.88, 11.15, 1.6], [55.16, 11.14, 1.4], [55.21, 11.19, 1.2],
  [54.95, 11.42, 1.5], [54.97, 11.53, 1.4], [55.75, 10.25, 1.3], [55.95, 10.45, 1.1], [55.78, 11.3, 1.1], [55.63, 12.77, 1.6], [56.2, 11.72, 1.1],
  [55.33, 10.97, 1.0], [54.93, 12.05, 1.2], [55.28, 8.56, 1.1], [55.32, 15.19, 0.9],
];
const disque = (lat: number, lon: number, r: number): [number, number][] => {
  const [x, y] = pt([lat, lon]);
  return Array.from({ length: 12 }, (_, k): [number, number] => [x + r * Math.cos((k * Math.PI) / 6), y + r * Math.sin((k * Math.PI) / 6)]);
};
// Le décor : la Suède et l'Allemagne.
const SUEDE: [number, number][] = [
  [58.35, 11.25], [58.1, 11.5], [57.7, 11.85], [57.1, 12.25], [56.67, 12.85], [56.45, 12.8], [56.3, 12.45], [56.2, 12.55], [56.05, 12.69], [55.87, 12.83],
  [55.6, 13.0], [55.4, 12.85], [55.37, 13.15], [55.43, 13.82], [55.4, 14.15], [55.55, 14.35], [55.93, 14.3], [56.05, 14.6], [56.15, 14.85], [56.15, 15.6],
  [58.5, 15.6], [58.5, 11.25],
];
const ALLEMAGNE: [number, number][] = [
  [54.91, 8.65], [54.82, 9.42], [54.8, 9.85], [54.6, 10.02], [54.47, 9.9], [54.42, 10.2], [54.35, 10.7], [54.1, 10.8], [54.0, 10.9], [53.95, 11.4],
  [54.15, 11.95], [54.4, 12.5], [54.45, 13.0], [54.6, 13.1], [54.68, 13.4], [54.5, 13.7], [54.25, 13.9], [53.8, 14.2], [53.0, 14.2], [53.0, 8.6],
  [54.3, 8.6], [54.5, 8.95], [54.8, 8.75],
];
const SYLT: [number, number][] = [[55.05, 8.4], [54.9, 8.32], [54.75, 8.28], [54.75, 8.33], [54.9, 8.39], [55.0, 8.45]];
const FEHMARN: [number, number][] = [[54.53, 11.05], [54.5, 11.3], [54.42, 11.25], [54.44, 11.05]];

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

// 1 le Jutland, 2 Seeland, 3 les autres îles, 4 la Suède et l'Allemagne ; 0 la mer.
const ZONES = [[JUTLAND.map(pt)], [SEELAND.map(pt)], [...ILES.map((p) => p.map(pt)), ...ILOTS.map(([a, b, r]) => disque(a, b, r))], [SUEDE, ALLEMAGNE, SYLT, FEHMARN].map((p) => p.map(pt))];
const PAR_ZONE = ZONES.flatMap((polys, z) => polys.map((p) => ({ p, z: z + 1 })));
const CARTE = aLaDemande(() => {
  const brut = raster(PAR_ZONE.map((e) => e.p));
  return { zone: (x: number, y: number) => { const k = brut.zone(x, y); return k ? PAR_ZONE[k - 1].z : 0; }, bord: brut.bord };
});

const COPENHAGUE = pt([55.68, 12.57]);
// Les étiquettes, que les points laissent libres.
const ETIQ_JUTLAND = [70, 95, 136, 111], ETIQ_COPENHAGUE = [219, 136, 302, 154];
const libre = (x: number, y: number) => [ETIQ_JUTLAND, ETIQ_COPENHAGUE].every(([a, b, c, d]) => x < a || x > c || y < b || y > d);

/** Une terre : un bord serré, un dedans clairsemé. */
function terre(P: Pinceau, z: number, bord: Couleur, plein: Couleur, fond: number, d = 1.4) {
  P.semer((x, y) => x > 3 && x < 357 && y > 3 && y < 237 && CARTE().zone(x, y) === z && libre(x, y), [3, 3, 357, 237], {
    d,
    r: (x, y) => (CARTE().bord(x, y) < 1.3 ? 0.8 : 0.62),
    c: (x, y) => (CARTE().bord(x, y) < 1.3 ? bord : plein),
    proba: (x, y) => (CARTE().bord(x, y) < 1.3 ? 1 : fond),
    t: (x) => (0.35 * x) / 360,
  });
}

// Le centre de chaque île, pour les allumer tour à tour.
const CENTRES = [...ILES.map((p) => { const q = p.map(pt); return [q.reduce((s, a) => s + a[0], 0) / q.length, q.reduce((s, a) => s + a[1], 0) / q.length]; }), ...ILOTS.map(([a, b]) => pt([a, b]))];

export const dessin: Dessin = (P) => {
  // Le décor : la Suède et l'Allemagne.
  terre(P, 4, "gris", "pale", 0.12, 1.9);
  // Le Jutland.
  P.etape("souffle");
  terre(P, 1, "encre", "encre", 0.16);
  P.texte(100, 103, "Jutland", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Des îles par centaines.
  P.etape("souffle");
  terre(P, 3, "encre", "encre", 0.2, 1.2);
  // Seeland, la plus vaste, et Copenhague.
  P.etape("carillon");
  terre(P, 2, "rose", "rose", 0.32, 1.3);
  P.bille(COPENHAGUE[0], COPENHAGUE[1], 3.6, "encre", 0.1);
  P.texte(222, 145, "Copenhague", { police: "sans", gras: true, taille: 14, c: "rose", aligne: "left" });
};

// Les îles s'allument tour à tour ; Copenhague bat doucement.
const tour = (p: { x: number; y: number }, t: number) => (proche(p.x, p.y, CENTRES) === Math.floor(t * 2.2) % CENTRES.length ? 1.6 : 1);
export const vie: Vie = (p, _i, t) => {
  if (p.e === 2) return [0, 0, tour(p, t), 1];
  if (p.e === 3 && Math.hypot(p.x - COPENHAGUE[0], p.y - COPENHAGUE[1]) < 4.5) return [0, 0, 1 + 0.35 * Math.max(0, Math.sin(t * 2.4)), 1];
  return [0, 0, 1, 1];
};
