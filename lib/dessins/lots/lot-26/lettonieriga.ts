/* d8cdbc63-21cf-4023-825b-603530240b9b — Riga est la capitale de quel pays ? → Lettonie. Les trois pays baltes empilés du nord au sud : l'Estonie, la Lituanie, puis la Daugava qui file vers la mer ; au carillon, la Lettonie s'allume au milieu, et Riga à l'embouchure du fleuve, au fond du golfe. */
import { aLaDemande, dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "lettonieriga";

// Projection simple : x suit la longitude × cos(56,8°), y suit −latitude.
const S = 34.5, COS = Math.cos((56.8 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon - 24.6) * COS * S, 120 - (lat - 56.8) * S];
const carte = (pts: [number, number][]) => pts.map(pt);

// Les deux frontières lettones, de mémoire (latitude, longitude) : avec l'Estonie d'ouest en est, avec la Lituanie d'est en ouest.
const NORD: [number, number][] = [[57.87, 24.36], [58.08, 25.2], [57.9, 25.6], [57.78, 26.03], [57.6, 26.6], [57.52, 27.35]];
const SUD: [number, number][] = [[55.67, 26.63], [56.0, 25.8], [56.15, 25.0], [56.35, 24.0], [56.3, 23.0], [56.4, 22.0], [56.07, 21.06]];

const ESTONIE = carte([
  [59.35, 24.05], [59.45, 24.4], [59.44, 24.75], [59.55, 24.85], [59.5, 25.4], [59.6, 25.9], [59.5, 26.5], [59.45, 27.2], [59.46, 28.04], [59.38, 28.19],
  [59.2, 28.0], [59.0, 27.75], [58.8, 27.55], [58.55, 27.45], [58.3, 27.5], [58.05, 27.6], [57.88, 27.8], [57.75, 27.8], [57.55, 27.55],
  ...[...NORD].reverse(),
  [58.07, 24.49], [58.38, 24.5], [58.3, 23.75], [58.57, 23.51], [58.94, 23.54], [59.2, 23.5],
]);
const SAAREMAA = carte([[58.6, 22.0], [58.65, 22.6], [58.6, 23.3], [58.4, 23.2], [58.25, 22.7], [58.05, 22.3], [57.91, 22.05], [58.1, 22.0], [58.3, 21.85]]);
const HIIUMAA = carte([[59.05, 22.45], [59.08, 22.8], [58.9, 23.05], [58.75, 22.75], [58.7, 22.35], [58.92, 22.05]]);
// La Lettonie : sa côte, du sud-ouest au cap Kolka puis au fond du golfe, et ses frontières.
const LETTONIE = carte([
  [56.07, 21.06], [56.51, 21.01], [56.89, 21.18], [57.39, 21.56], [57.6, 21.9], [57.76, 22.6], [57.4, 23.1], [57.16, 23.22], [56.97, 23.6], [57.05, 24.03],
  [57.26, 24.41], [57.6, 24.38], ...NORD,
  [57.0, 27.85], [56.85, 28.15], [56.17, 28.15], [55.85, 27.6], ...SUD,
]);
// La Lituanie : sa frontière nord d'ouest en est, puis ses frontières de l'est et du sud, et sa côte.
const LITUANIE = carte([
  ...[...SUD].reverse(), [55.25, 26.8], [54.95, 26.2], [54.6, 25.75], [54.3, 25.6], [54.15, 24.9], [53.9, 24.1], [53.95, 23.5], [54.36, 22.79],
  [54.6, 22.8], [55.05, 22.6], [55.08, 22.0], [55.3, 21.25], [55.71, 21.13],
]);
// La Daugava, de la Biélorussie à son embouchure.
const DAUGAVA = carte([[55.75, 28.25], [55.85, 27.6], [55.9, 27.17], [55.87, 26.53], [56.1, 26.1], [56.5, 25.86], [56.6, 25.25], [56.82, 24.6], [56.95, 24.1], [57.05, 24.03]]);
const RIGA = pt([56.95, 24.1]);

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
// 1 l'Estonie, 2 la Lettonie, 3 la Lituanie, 0 ailleurs.
const CARTE = aLaDemande(() => raster([[ESTONIE, 1], [SAAREMAA, 1], [HIIUMAA, 1], [LETTONIE, 2], [LITUANIE, 3]]));

// Les deux étiquettes : Riga sous son point, qui laisse voir le golfe ; Lettonie à droite de la carte.
const ETIQ_RIGA: [number, number] = [RIGA[0] - 3, RIGA[1] + 12];
const ETIQ_PAYS: [number, number] = [pt([56.9, 28.4])[0] + 4, pt([56.9, 28.4])[1]];
const libre = (x: number, y: number) => !(x < ETIQ_RIGA[0] + 3 && x > ETIQ_RIGA[0] - 34 && Math.abs(y - ETIQ_RIGA[1]) < 7) && dist(x, y, RIGA[0], RIGA[1]) > 5;

/** Un pays : serré le long de ses côtes et frontières, clairsemé dedans. */
function pays(P: Pinceau, z: number, c: Couleur, fond: number) {
  P.semer((x, y) => CARTE().zone(x, y) === z && libre(x, y), [80, 10, 280, 230], {
    d: 1.5,
    r: 0.7,
    c,
    proba: (x, y) => fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 2),
    t: (_x, y) => (0.3 * (y - 10)) / 220,
  });
}

export const dessin: Dessin = (P) => {
  // L'Estonie, au nord.
  P.etape("souffle");
  pays(P, 1, "gris", 0.06);
  // La Lituanie, au sud.
  P.etape("souffle");
  pays(P, 3, "gris", 0.06);
  // La Daugava, qui descend vers le golfe.
  P.etape("goutte");
  P.trace(DAUGAVA, { pas: 1.6, r: 0.85, c: "bleu", t0: 0, t1: 0.35 });
  // La Lettonie, au milieu, et Riga à l'embouchure.
  P.etape("carillon");
  pays(P, 2, "rose", 0.1);
  P.bille(RIGA[0], RIGA[1], 4.5, "encre", 0.15);
  P.texte(ETIQ_RIGA[0], ETIQ_RIGA[1], "Riga", { police: "sans", gras: true, taille: 14, c: "encre", aligne: "right" });
  P.texte(ETIQ_PAYS[0], ETIQ_PAYS[1], "Lettonie", { police: "sans", gras: true, taille: 16, c: "rose", aligne: "left" });
};

// La Daugava coule vers la mer ; la Lettonie, celle du milieu, respire doucement.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "bleu") {
    const d = dist(p.x, p.y, RIGA[0], RIGA[1]);
    const u = d - (110 - ((t * 45) % 130));
    return [0, 0, 1 + 0.8 * Math.exp(-(u * u) / 50), 1];
  }
  if (p.c === "rose" || (p.c === "encre" && dist(p.x, p.y, RIGA[0], RIGA[1]) < 5.5)) {
    const s = 0.02 * Math.sin(t * 1.4);
    return [(p.x - RIGA[0] - 30) * s, (p.y - RIGA[1]) * s, 1, 1];
  }
  return [0, 0, 1, 1];
};
