/* 86daacbf-07fe-4d57-b80f-483cd006983b — Lequel des pays scandinaves a le plus vaste territoire en Europe ? → La Suède. La Scandinavie dans une projection qui respecte les aires : la Norvège longue et fine, la Finlande, le Danemark, puis la Suède, la plus vaste, qui s'allume au carillon avec ses 450 000 km². */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "scandinaviesuede";

// Projection sinusoïdale, qui garde les aires : x suit (longitude − 17°) × cos(latitude), y suit −latitude.
const K = 12.4, LON0 = 17, LAT0 = 62.85, RAD = Math.PI / 180;
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [175 + (lon - LON0) * Math.cos(lat * RAD) * K, 120 - (lat - LAT0) * K];

// Les côtes et les frontières, de mémoire, en (latitude, longitude).
const COTE_NORVEGE: [number, number][] = [
  [59.1, 11.27], [59.2, 10.95], [59.43, 10.65], [59.9, 10.75], [59.75, 10.45], [59.4, 10.4], [59.05, 10.05], [58.75, 9.4], [58.45, 8.77], [58.15, 8.0],
  [57.98, 7.05], [58.1, 6.6], [58.4, 5.9], [58.7, 5.55], [58.95, 5.6], [59.3, 5.3], [59.8, 5.2], [60.4, 5.0], [60.8, 4.95], [61.2, 4.95], [61.6, 4.95],
  [62.2, 5.1], [62.5, 6.0], [62.8, 6.6], [63.1, 7.7], [63.45, 8.5], [63.7, 9.5], [64.0, 9.9], [64.5, 10.6], [64.9, 11.2], [65.4, 12.0], [66.0, 12.6],
  [66.5, 13.0], [67.0, 14.0], [67.28, 14.4], [67.6, 14.8], [67.9, 15.3], [68.05, 16.35], [68.35, 16.0], [68.6, 15.5], [68.85, 15.8], [69.15, 16.2],
  [69.3, 17.0], [69.5, 17.6], [69.7, 18.5], [69.85, 19.5], [70.05, 20.4], [70.25, 21.5], [70.5, 22.4], [70.65, 23.6], [70.95, 24.6], [71.17, 25.78],
  [71.08, 26.8], [71.13, 27.65], [70.85, 28.8], [70.6, 29.8], [70.37, 31.1], [70.07, 29.75], [70.15, 28.6], [69.95, 29.4], [69.73, 30.05], [69.79, 30.82],
];
const NORVEGE_RUSSIE: [number, number][] = [[69.05, 28.93], [69.3, 29.2], [69.5, 29.9], [69.68, 30.12], [69.79, 30.82]];
const NORVEGE_FINLANDE: [number, number][] = [
  [69.06, 20.55], [68.85, 22.1], [68.7, 22.8], [68.55, 23.8], [68.6, 24.6], [68.95, 25.2], [69.4, 25.85], [69.65, 26.3], [69.9, 27.0], [70.08, 27.9],
  [69.9, 28.5], [69.6, 29.1], [69.05, 28.93],
];
const NORVEGE_SUEDE: [number, number][] = [
  [59.1, 11.27], [59.25, 11.6], [59.7, 11.9], [60.0, 12.5], [60.5, 12.55], [61.0, 12.65], [61.6, 12.4], [62.3, 12.25], [63.0, 12.1], [63.6, 12.3],
  [64.0, 13.3], [64.5, 14.0], [65.0, 14.1], [65.5, 14.4], [66.1, 14.6], [66.6, 15.5], [67.1, 16.4], [67.6, 16.3], [68.05, 16.65], [68.25, 17.4],
  [68.43, 18.13], [68.55, 19.0], [68.75, 20.0], [69.06, 20.55],
];
const SUEDE_FINLANDE: [number, number][] = [
  [69.06, 20.55], [68.9, 21.1], [68.7, 21.6], [68.44, 22.5], [68.2, 23.1], [67.95, 23.6], [67.6, 23.5], [67.2, 23.55], [66.8, 23.9], [66.4, 23.65],
  [66.1, 23.9], [65.83, 24.13],
];
const COTE_SUEDE: [number, number][] = [
  [65.83, 24.13], [65.82, 23.9], [65.6, 22.4], [65.32, 21.5], [64.75, 21.25], [64.2, 20.9], [63.8, 20.3], [63.5, 19.6], [63.25, 18.7], [62.6, 17.95],
  [62.4, 17.4], [61.75, 17.15], [61.3, 17.15], [60.7, 17.25], [60.45, 18.2], [60.3, 18.6], [59.85, 18.9], [59.4, 18.8], [59.0, 18.0], [58.75, 17.1],
  [58.4, 16.8], [57.75, 16.65], [57.25, 16.45], [56.65, 16.35], [56.2, 15.85], [56.15, 15.6], [56.15, 14.85], [56.05, 14.6], [55.93, 14.3], [55.55, 14.35],
  [55.4, 14.15], [55.43, 13.82], [55.37, 13.15], [55.4, 12.85], [55.6, 13.0], [55.87, 12.83], [56.05, 12.69], [56.2, 12.55], [56.3, 12.45], [56.45, 12.8],
  [56.67, 12.85], [57.1, 12.25], [57.7, 11.85], [58.1, 11.5], [58.35, 11.25], [58.95, 11.17], [59.1, 11.27],
];
const FINLANDE_RUSSIE: [number, number][] = [
  [69.05, 28.93], [68.9, 28.7], [68.6, 28.5], [68.1, 29.3], [67.6, 29.8], [66.9, 29.1], [66.4, 29.5], [65.8, 30.0], [65.2, 29.8], [64.8, 29.9], [64.3, 30.1],
  [63.8, 30.5], [63.3, 31.2], [62.9, 31.58], [62.5, 31.3], [62.1, 30.7], [61.7, 30.0], [61.3, 29.3], [61.0, 28.6], [60.6, 27.85], [60.55, 27.75],
];
const COTE_FINLANDE: [number, number][] = [
  [65.85, 24.15], [65.75, 24.55], [65.35, 25.3], [65.0, 25.45], [64.7, 24.5], [64.25, 23.95], [63.85, 23.1], [63.6, 22.6], [63.1, 21.55], [62.6, 21.2],
  [62.0, 21.35], [61.5, 21.5], [61.1, 21.45], [60.8, 21.35], [60.45, 22.0], [60.1, 22.4], [59.82, 22.95], [60.0, 23.5], [60.1, 24.3], [60.17, 24.94],
  [60.35, 25.6], [60.45, 26.3], [60.47, 26.95], [60.55, 27.75],
];
const JUTLAND: [number, number][] = [
  [57.74, 10.64], [57.59, 9.96], [57.37, 9.71], [57.12, 8.6], [56.77, 8.23], [56.55, 8.12], [56.1, 8.12], [55.75, 8.17], [55.56, 8.07], [55.47, 8.45],
  [55.25, 8.65], [54.91, 8.65], [54.85, 9.0], [54.82, 9.42], [54.92, 9.6], [55.05, 9.5], [55.25, 9.55], [55.49, 9.6], [55.56, 9.75], [55.71, 10.02],
  [56.0, 10.25], [56.15, 10.22], [56.2, 10.6], [56.41, 10.92], [56.5, 10.75], [56.6, 10.35], [56.75, 10.3], [56.95, 10.3], [57.15, 10.45], [57.44, 10.54],
  [57.6, 10.58],
];
const FIONIE: [number, number][] = [[55.57, 10.09], [55.52, 9.73], [55.27, 9.88], [55.1, 10.24], [55.06, 10.61], [55.25, 10.8], [55.32, 10.79], [55.45, 10.66], [55.62, 10.62], [55.5, 10.3]];
const SEELAND: [number, number][] = [
  [55.68, 12.6], [56.04, 12.61], [56.12, 12.31], [55.97, 11.85], [55.95, 11.4], [55.75, 11.15], [55.68, 11.08], [55.5, 11.1], [55.33, 11.14], [55.22, 11.3],
  [55.17, 11.6], [55.05, 11.75], [55.0, 11.9], [55.1, 12.15], [55.27, 12.43], [55.45, 12.2], [55.6, 12.35],
];
const LOLLAND_FALSTER: [number, number][] = [[54.85, 10.95], [54.97, 11.15], [54.95, 11.5], [54.87, 11.8], [54.95, 11.95], [54.9, 12.15], [54.57, 11.93], [54.69, 11.39], [54.75, 11.1]];
const BORNHOLM: [number, number][] = [[55.3, 14.77], [55.25, 15.1], [55.0, 15.08], [55.05, 14.7], [55.2, 14.7]];

const rev = <T,>(a: T[]) => [...a].reverse();
const NORVEGE = [...COTE_NORVEGE, ...rev(NORVEGE_RUSSIE), ...rev(NORVEGE_FINLANDE), ...rev(NORVEGE_SUEDE)];
const SUEDE = [...NORVEGE_SUEDE, ...SUEDE_FINLANDE, ...COTE_SUEDE];
const FINLANDE = [...rev(SUEDE_FINLANDE), ...NORVEGE_FINLANDE, ...FINLANDE_RUSSIE, ...rev(COTE_FINLANDE)];
const DANEMARK = [JUTLAND, FIONIE, SEELAND, LOLLAND_FALSTER, BORNHOLM];

// La projection garde les aires : on les vérifie, en km², contre les superficies connues (la Suède : 450 000 km², dit l'information).
const KM = 6371 * RAD;
const aire = (pts: [number, number][]) => {
  let s = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ya, xa] = [pts[j][0] * KM, pts[j][1] * Math.cos(pts[j][0] * RAD) * KM];
    const [yb, xb] = [pts[i][0] * KM, pts[i][1] * Math.cos(pts[i][0] * RAD) * KM];
    s += xa * yb - xb * ya;
  }
  return Math.abs(s) / 2;
};
const AIRES = { suede: aire(SUEDE), norvege: aire(NORVEGE), finlande: aire(FINLANDE), danemark: DANEMARK.reduce((s, p) => s + aire(p), 0) };
const CONNUES = { suede: 450000, norvege: 324000, finlande: 338000, danemark: 43000 };
for (const [pays, km2] of Object.entries(CONNUES)) {
  const a = AIRES[pays as keyof typeof AIRES];
  if (Math.abs(a / km2 - 1) > 0.08) throw new Error(`scandinaviesuede : ${pays} fait ${Math.round(a)} km² sur la carte`);
}
if (Math.max(AIRES.norvege, AIRES.finlande, AIRES.danemark) >= AIRES.suede) throw new Error("scandinaviesuede : la Suède n'est pas la plus vaste sur la carte");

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
// 1 la Norvège, 2 la Suède, 3 la Finlande, 4 à 8 le Danemark ; 0 la mer.
const CARTE = aLaDemande(() => raster([NORVEGE, SUEDE, FINLANDE, ...DANEMARK].map((p) => p.map(pt))));
const boiteDe = (pays: [number, number][][]) => {
  const xy = pays.flat().map(pt);
  const xs = xy.map((p) => p[0]), ys = xy.map((p) => p[1]);
  return [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1] as [number, number, number, number];
};

/** Un pays : un bord serré, un dedans clairsemé. */
function pays(P: Pinceau, zones: number[], polys: [number, number][][], c: Couleur, fond: number) {
  const b = boiteDe(polys);
  P.semer((x, y) => zones.includes(CARTE().zone(x, y)), b, {
    d: 1.25,
    r: (x, y) => (CARTE().bord(x, y) < 1.3 ? 0.8 : 0.62),
    c,
    proba: (x, y) => (CARTE().bord(x, y) < 1.3 ? 1 : fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 1.6)),
    t: (_x, y) => (0.35 * (y - b[1])) / (b[3] - b[1]),
  });
}

const CENTRE_SUEDE = pt([62.2, 16.2]);

export const dessin: Dessin = (P) => {
  // La Norvège : longue, fine.
  P.etape("souffle");
  pays(P, [1], [NORVEGE], "gris", 0.22);
  // La Finlande.
  P.etape("souffle");
  pays(P, [3], [FINLANDE], "gris", 0.22);
  // Le Danemark, tout petit.
  P.etape("goutte");
  pays(P, [4, 5, 6, 7, 8], DANEMARK, "gris", 0.22);
  // La Suède, la plus vaste.
  P.etape("carillon");
  pays(P, [2], [SUEDE], "rose", 0.5);
  P.texte(188, 176, "Suède", { police: "sans", gras: true, taille: 16, c: "rose", aligne: "left" });
  P.texte(188, 195, "450 000 km²", { police: "sans", gras: true, taille: 14, c: "rose", aligne: "left" });
};

// La Suède, la plus vaste, s'étale doucement ; les autres restent posés.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const s = 0.025 * (0.5 + 0.5 * Math.sin(t * 1.6));
  return [(p.x - CENTRE_SUEDE[0]) * s, (p.y - CENTRE_SUEDE[1]) * s, 1, 1];
};
