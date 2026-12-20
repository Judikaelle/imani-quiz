/* 2e75312f-e4ef-477b-bb28-5cef86a18468 — Bratislava est la capitale de quel pays ? → Slovaquie. L'Autriche et la Hongrie en retrait, le Danube qui passe ; la Slovaquie se pose, et Bratislava s'allume au carillon tout à son extrémité ouest, là où les deux voisins viennent la toucher. */
import { aLaDemande, dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "slovaquiebratislava";

// Projection simple : x suit la longitude × cos(48,6°), y suit −latitude.
const S = 64, COS = Math.cos((48.6 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon - 19.3) * COS * S, 120 - (lat - 48.6) * S];
const carte = (pts: [number, number][]) => pts.map(pt);

// La frontière sud de la Slovaquie, d'est en ouest (latitude, longitude) : celle qu'elle partage avec la Hongrie, Danube compris.
const SUD: [number, number][] = [
  [48.4, 22.15], [48.45, 21.8], [48.55, 21.5], [48.55, 21.15], [48.45, 20.8], [48.3, 20.5], [48.25, 20.15], [48.15, 19.9], [48.1, 19.6],
  [48.1, 19.2], [47.98, 18.95], [47.82, 18.8], [47.76, 18.5], [47.75, 18.1], [47.76, 17.75], [47.87, 17.45], [48.01, 17.16],
];
// La frontière avec l'Autriche, du tripoint hongrois jusqu'au confluent de la Morava et de la Thaya.
const OUEST: [number, number][] = [[48.01, 17.16], [48.12, 17.02], [48.17, 16.97], [48.4, 16.85], [48.62, 16.94]];
// La Slovaquie : l'ouest, puis le nord (Tchéquie, Pologne), l'est (Ukraine), et le sud.
const SLOVAQUIE = carte([
  ...OUEST,
  [48.78, 17.2], [48.85, 17.45], [48.98, 17.7], [49.1, 18.05], [49.3, 18.2], [49.45, 18.55], [49.52, 18.85],
  [49.45, 19.05], [49.58, 19.3], [49.61, 19.47], [49.42, 19.8], [49.22, 19.95], [49.3, 20.2], [49.42, 20.4], [49.35, 20.7], [49.45, 21.0],
  [49.4, 21.5], [49.43, 21.9], [49.2, 22.3], [49.09, 22.56],
  [48.85, 22.4], [48.6, 22.25],
  ...SUD,
]);
// L'Autriche, coupée au bord de la carte.
const AUTRICHE = carte([[48.62, 16.94], ...[...OUEST].reverse().slice(1), [47.85, 17.05], [47.7, 17.08], [47.5, 16.7], [47.3, 16.45], [46.5, 16.3], [46.5, 14.0], [48.85, 14.0], [48.78, 16.5], [48.72, 16.9]]);
// La Hongrie, coupée au bord de la carte.
const HONGRIE = carte([...[...SUD].reverse(), [48.1, 22.6], [47.95, 22.9], [47.75, 22.45], [47.5, 22.05], [47.2, 21.75], [47.0, 21.65], [46.5, 21.4], [46.5, 16.3], [47.3, 16.45], [47.5, 16.7], [47.7, 17.08], [47.85, 17.05]]);
// Le Danube, de Vienne à Budapest.
const DANUBE = carte([
  [48.21, 16.37], [48.17, 16.6], [48.14, 16.95], [48.14, 17.11], [48.01, 17.25], [47.87, 17.45], [47.76, 17.75], [47.75, 18.1], [47.76, 18.5],
  [47.8, 18.75], [47.8, 18.95], [47.7, 19.07], [47.5, 19.05], [47.1, 18.95],
]);
const BRATISLAVA = pt([48.145, 17.11]);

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
// 1 la Slovaquie, 2 l'Autriche, 3 la Hongrie, 0 ailleurs.
const CARTE = aLaDemande(() => raster([[AUTRICHE, 2], [HONGRIE, 3], [SLOVAQUIE, 1]]));

// La carte s'efface vers les bords du cadre : seuls les deux voisins s'y coupent.
const lisse = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const fondu = (x: number, y: number) => lisse(4, 26, x) * lisse(236, 210, y);

// Les deux étiquettes, que la terre laisse libres.
const ETIQ_PAYS: [number, number] = [pt([48.78, 19.7])[0], pt([48.78, 19.7])[1]];
const ETIQ_VILLE: [number, number] = [BRATISLAVA[0] - 28, BRATISLAVA[1] + 31];
const libre = (x: number, y: number) =>
  !(Math.abs(x - ETIQ_PAYS[0]) < 46 && Math.abs(y - ETIQ_PAYS[1]) < 10) && !(Math.abs(x - ETIQ_VILLE[0]) < 43 && Math.abs(y - ETIQ_VILLE[1]) < 9) && dist(x, y, BRATISLAVA[0], BRATISLAVA[1]) > 7;

/** Une terre : serrée le long de ses frontières, clairsemée dedans. */
function terre(P: Pinceau, z: number, c: "encre" | "gris", fond: number) {
  P.semer((x, y) => CARTE().zone(x, y) === z && libre(x, y), [2, 15, 345, 238], {
    d: 1.6,
    r: 0.7,
    c,
    proba: (x, y) => (fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 2.2)) * fondu(x, y),
    t: (x) => (0.3 * x) / 345,
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : les deux voisins, et le Danube.
  terre(P, 2, "gris", 0.04);
  terre(P, 3, "gris", 0.04);
  P.trace(DANUBE, { pas: 1.8, r: 0.85, c: "bleu" });
  // La Slovaquie.
  P.etape("souffle");
  terre(P, 1, "encre", 0.08);
  P.texte(ETIQ_PAYS[0], ETIQ_PAYS[1], "Slovaquie", { police: "sans", gras: true, taille: 17, c: "encre" });
  // Bratislava, tout à l'ouest, entre l'Autriche et la Hongrie.
  P.etape("carillon");
  P.bille(BRATISLAVA[0], BRATISLAVA[1], 5.5, "rose", 0);
  P.texte(ETIQ_VILLE[0], ETIQ_VILLE[1], "Bratislava", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Le Danube coule vers l'est ; Bratislava bat doucement à la frontière.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") return [0, 0, 1 + 0.22 * Math.max(0, Math.sin(t * 2.4)), 1];
  if (p.c !== "bleu") return [0, 0, 1, 1];
  const u = p.x - (((t * 50) % 180) - 10);
  return [0, 0, 1 + 0.8 * Math.exp(-(u * u) / 120), 1];
};
