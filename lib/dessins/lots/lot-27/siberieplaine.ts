/* 79df47bd-f6dc-433e-961a-6091f27d56db — Avec environ 2,6 à 3 millions de km², quelle immense plaine, l'une des plus vastes étendues plates d'un seul tenant au monde, s'étend de l'Oural au fleuve Ienisseï ? → Plaine de Sibérie occidentale. L'Oural à l'ouest, l'Ienisseï à l'est ; entre eux, l'Ob et l'Irtych, les marais de Vassiougan à l'échelle de la plaine, puis la plaine elle-même au carillon. */
import { aLaDemande, distSeg, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "siberieplaine";

type Pts = [number, number][];
// Projection simple : x proportionnel à la longitude × cos(62°), y à −latitude. Contours tracés de mémoire (longitude, latitude).
const KX = 9 * Math.cos((62 * Math.PI) / 180), KY = 9;
const pr = ([lon, lat]: readonly [number, number]): [number, number] => [180 + (lon - 76) * KX, 12 + (74.5 - lat) * KY];
const proj = (pts: Pts): Pts => pts.map(pr);

// La plaine : le pied de l'Oural, la côte de la mer de Kara (Yamal, golfe de l'Ob, Gydan), l'Ienisseï, puis l'Altaï et les steppes kazakhes.
const PLAINE_LL: Pts = [
  [62.0, 52.0], [61.0, 54.0], [60.8, 56.0], [60.3, 58.5], [60.0, 61.0], [60.5, 63.0], [62.5, 65.2], [64.5, 66.8], [66.0, 67.8], [66.5, 68.6],
  [68.3, 69.3], [67.3, 70.6], [68.7, 72.0], [70.0, 73.0], [70.8, 73.2], [72.5, 72.0], [72.8, 71.0], [72.6, 69.5], [72.0, 68.0], [72.3, 66.7],
  [73.6, 66.8], [74.3, 68.0], [74.0, 69.5], [73.6, 71.0], [73.8, 72.4], [75.5, 72.4], [78.5, 72.4], [80.5, 72.0], [80.5, 71.0], [82.6, 70.2],
  [84.2, 69.7], [86.2, 69.4], [86.6, 67.5], [87.9, 65.8], [88.9, 63.5], [90.0, 61.6], [91.5, 60.0], [92.2, 58.45], [93.0, 57.0], [92.9, 56.0],
  [90.5, 56.25], [88.5, 55.8], [87.0, 55.8], [85.5, 54.8], [84.5, 53.8], [83.0, 52.6], [81.5, 51.5], [79.0, 51.8], [76.0, 51.8], [72.0, 52.5],
  [69.0, 52.5], [65.0, 52.0],
];
const PLAINE = proj(PLAINE_LL);
const IENISSEI = proj([
  [91.4, 53.1], [91.4, 53.7], [92.0, 55.2], [92.9, 56.0], [93.0, 57.0], [92.2, 58.45], [91.5, 60.0], [90.0, 61.6], [88.9, 63.5], [87.9, 65.8],
  [86.6, 67.5], [86.2, 69.4], [84.2, 69.7],
]);
const OB = proj([
  [83.8, 53.35], [82.9, 55.0], [82.9, 58.3], [81.5, 59.0], [77.9, 60.4], [76.5, 60.93], [73.4, 61.25], [71.0, 61.1], [69.0, 61.0], [68.5, 62.2],
  [66.5, 62.8], [65.0, 63.9], [65.5, 65.5], [66.6, 66.5], [69.5, 66.7], [72.3, 66.7],
]);
const IRTYCH = proj([[77.0, 52.3], [75.5, 53.8], [73.4, 55.0], [74.4, 56.9], [71.5, 57.8], [68.25, 58.2], [68.5, 59.5], [69.0, 61.0]]);
const OURAL = proj([[58.6, 51.2], [59.1, 53.5], [59.5, 56.0], [59.3, 58.5], [59.4, 61.0], [59.3, 63.0], [60.5, 64.8], [62.5, 66.2], [65.0, 67.4], [66.3, 68.2]]);
// Le reste de la côte arctique, et le sud de la Nouvelle-Zemble.
const COTE_OUEST = proj([[39.8, 64.6], [40.5, 65.5], [43.2, 66.4], [44.2, 68.4], [46.0, 67.8], [50.0, 68.2], [53.5, 68.9], [58.5, 68.9], [60.5, 69.8], [64.0, 69.3], [66.5, 68.6]]);
const COTE_EST = proj([[84.2, 69.7], [83.0, 71.0], [82.0, 72.5], [83.5, 73.5], [86.5, 74.0], [90.0, 75.5], [95.0, 76.0], [100.0, 76.6]]);
const ZEMBLE = proj([[52.5, 71.5], [54.0, 73.5], [57.0, 75.3], [62.0, 76.4], [68.5, 76.9], [66.0, 76.0], [60.0, 75.0], [57.5, 73.5], [56.0, 71.5], [54.0, 70.7]]);

// Les marais de Vassiougan : 51 600 km², une ellipse deux fois plus longue que large, à l'échelle de la carte à 57° N.
const MARAIS = pr([78.5, 57.0]);
const KM_X = (111.32 * Math.cos((57 * Math.PI) / 180)) / KX, KM_Y = 110.57 / KY; // km par unité de la toile, à 57° N
const DEMI_LONG = Math.sqrt((51600 * 2) / Math.PI), DEMI_LARGE = DEMI_LONG / 2; // km
const RX = DEMI_LONG / KM_X, RY = DEMI_LARGE / KM_Y;
const dansMarais = (x: number, y: number) => ((x - MARAIS[0]) / RX) ** 2 + ((y - MARAIS[1]) / RY) ** 2 <= 1;

// Un masque de la plaine au demi-pixel, rempli une fois par lignes de balayage, et la distance au bord de chaque case.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(poly: Pts) {
  const plein = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) {
    const y = (j + 0.5) / RES;
    const xs: number[] = [];
    for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
      const [xi, yi] = poly[i], [xk, yk] = poly[k];
      if (yi > y !== yk > y) xs.push(((xk - xi) * (y - yi)) / (yk - yi) + xi);
    }
    xs.sort((a, b) => a - b);
    for (let m = 0; m + 1 < xs.length; m += 2)
      for (let i = Math.max(0, Math.ceil(xs[m] * RES - 0.5)); i < Math.min(W, Math.ceil(xs[m + 1] * RES - 0.5)); i++) plein[j * W + i] = 1;
  }
  const bord = new Float32Array(W * H).fill(1e9);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const z = plein[j * W + i];
      if ((i > 0 && plein[j * W + i - 1] !== z) || (i < W - 1 && plein[j * W + i + 1] !== z) || (j > 0 && plein[(j - 1) * W + i] !== z) || (j < H - 1 && plein[(j + 1) * W + i] !== z)) bord[j * W + i] = 0.5;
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
  return { dedans: (x: number, y: number) => plein[cellule(x, y)] === 1, bord: (x: number, y: number) => bord[cellule(x, y)] / RES };
}
const CARTE = aLaDemande(() => raster(PLAINE));
const pres = (x: number, y: number, ligne: Pts, d: number) => {
  for (let k = 1; k < ligne.length; k++) if (distSeg(x, y, ligne[k - 1], ligne[k]) < d) return true;
  return false;
};

/** Une ligne en points serrés, seulement dans la toile, révélée d'un bout à l'autre. */
function trait(P: Pinceau, pts: Pts, c: Couleur, r: number, pas: number, duree = 0) {
  const n0 = pts.length - 1;
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / pas));
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      if (x > 2 && x < 358 && y > 2 && y < 238) P.point(x, y, r, c, (duree * (k - 1 + i / n)) / n0);
    }
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : le reste de la côte arctique.
  trait(P, COTE_OUEST, "gris", 0.5, 2.4);
  trait(P, COTE_EST, "gris", 0.5, 2.4);
  trait(P, [...ZEMBLE, ZEMBLE[0]], "gris", 0.5, 2.4);
  // L'Oural, à l'ouest : une crête de chevrons.
  P.etape("goutte");
  for (let k = 1; k < OURAL.length; k++) {
    const [x0, y0] = OURAL[k - 1], [x1, y1] = OURAL[k];
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7));
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n - 2, y = y0 + ((y1 - y0) * i) / n, dt = (0.35 * (240 - y)) / 240;
      for (let s = -4; s <= 4; s += 1) P.point(x + s, y + Math.abs(s) * 0.9 - 2, 0.75, "encre", dt);
    }
  }
  P.texte(OURAL[4][0] - 36, OURAL[4][1] + 2, "Oural", { police: "sans", gras: true, taille: 14, c: "encre" });
  // L'Ienisseï, à l'est.
  P.etape("goutte");
  trait(P, IENISSEI, "bleu", 1.05, 1.4, 0.4);
  P.texte(IENISSEI[7][0] + 36, IENISSEI[7][1] + 4, "Ienisseï", { police: "sans", gras: true, taille: 14, c: "bleu" });
  // Entre les deux, l'eau qui s'écoule mal : l'Ob, l'Irtych et les marais de Vassiougan.
  P.etape("souffle");
  trait(P, OB, "bleu", 0.75, 1.6, 0.4);
  trait(P, IRTYCH, "bleu", 0.75, 1.6, 0.4);
  P.semer(dansMarais, [MARAIS[0] - RX, MARAIS[1] - RY, MARAIS[0] + RX, MARAIS[1] + RY], { d: 1.1, r: 0.6, c: "bleu", t0: 0, t1: 0.3 });
  // La plaine, d'un seul tenant de l'Oural à l'Ienisseï.
  P.etape("carillon");
  P.semer(CARTE().dedans, [100, 4, 270, 226], {
    d: 1.6,
    r: (x, y) => 0.55 + 0.25 * Math.exp(-CARTE().bord(x, y) / 2),
    c: "rose",
    proba: (x, y) => (dansMarais(x, y) || pres(x, y, OB, 1.6) || pres(x, y, IRTYCH, 1.6) ? 0 : 0.2 + 0.8 * Math.exp(-CARTE().bord(x, y) / 2.2)),
    t: (x) => (0.4 * (x - 100)) / 170,
  });
};

// L'eau descend vers le nord : une onde remonte l'Ienisseï, l'Ob et l'Irtych ; les marais frémissent.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "bleu") return [0, 0, 1, 1];
  if (dansMarais(p.x, p.y)) return [0, 0, 1 + 0.25 * Math.sin(t * 2.2 + p.x * 0.4), 1];
  const u = 240 - p.y - (((t * 45) % 300) - 30);
  return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 300), 1];
};
