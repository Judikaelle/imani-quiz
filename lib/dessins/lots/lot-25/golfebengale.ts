/* 3aba721d-7e32-4d9e-8e14-aa16aab30883 — Quel golfe, d'une superficie de plus de 2 millions de km², est bordé par l'Inde, le Bangladesh, le Myanmar et le Sri Lanka ? → Le golfe du Bengale. La carte : l'Inde, le Bangladesh, le Myanmar et le Sri Lanka, le Gange puis le Brahmapoutre qui descendent vers leur delta, et au carillon le golfe qui les reçoit. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "golfebengale";

type LatLon = [number, number][];
// Projection simple : x suit la longitude × cos(18°), y suit −latitude.
const LAT0 = 16.5, LON0 = 85.5, S = 9.4, COS = Math.cos((18 * Math.PI) / 180);
const pt = ([la, lo]: readonly [number, number]): [number, number] => [180 + (lo - LON0) * COS * S, 120 - (la - LAT0) * S];

// Les contours, de mémoire, en (latitude, longitude) : la forme se reconnaît, elle n'est pas exacte.
// Le continent, du Pakistan à la péninsule malaise, refermé hors du cadre.
const CONTINENT: LatLon = [
  [40.0, 50.0], [25.0, 50.0], [24.85, 66.95], [24.0, 67.5], [23.6, 68.2], [23.0, 68.4], [22.8, 69.7], [22.9, 70.4], [22.5, 70.0], [22.3, 69.0],
  [21.6, 69.6], [20.9, 70.4], [20.7, 71.0], [21.5, 72.2], [22.3, 72.6], [21.6, 72.75], [21.1, 72.7], [20.4, 72.85], [18.95, 72.8], [17.0, 73.3],
  [15.5, 73.8], [14.8, 74.1], [12.9, 74.8], [11.25, 75.75], [9.95, 76.25], [8.5, 76.95], [8.08, 77.55], [8.8, 78.15], [9.28, 79.1], [10.0, 79.3],
  [10.3, 79.85], [10.77, 79.85], [11.93, 79.83], [13.08, 80.3], [14.4, 80.15], [16.2, 81.15], [16.6, 82.3], [16.95, 82.3], [17.7, 83.3], [18.3, 84.0],
  [19.3, 84.9], [19.8, 85.85], [20.3, 86.7], [20.8, 86.95], [21.5, 87.05], [21.6, 87.5], [21.65, 88.05], [21.65, 88.7], [21.7, 89.2], [21.85, 89.8],
  [22.0, 90.3], [22.25, 90.65], [22.6, 91.2], [22.8, 91.4], [22.3, 91.8], [21.45, 91.95], [20.75, 92.3], [20.15, 92.9], [19.4, 93.5], [18.4, 94.2],
  [17.6, 94.6], [16.7, 94.4], [16.0, 94.2], [15.8, 95.0], [16.2, 95.6], [16.5, 96.4], [17.2, 96.9], [16.9, 97.4], [16.45, 97.6], [15.25, 97.85],
  [14.1, 98.2], [12.4, 98.6], [11.0, 98.6], [10.0, 98.55], [7.9, 98.35], [8.0, 98.9], [7.5, 99.3], [6.6, 100.0], [5.5, 100.35], [4.8, 100.6],
  [3.0, 100.8], [3.0, 120.0], [40.0, 120.0],
];
const SRI_LANKA: LatLon = [
  [9.8, 80.2], [9.83, 80.25], [8.6, 81.25], [7.7, 81.7], [6.8, 81.85], [6.1, 81.2], [5.92, 80.6], [6.03, 80.2], [6.93, 79.85], [8.0, 79.8], [9.0, 79.9], [9.5, 80.0],
];
const ILES: LatLon[] = [
  // Les Andaman.
  [[13.7, 93.0], [13.0, 93.1], [12.0, 93.0], [11.6, 92.8], [10.5, 92.65], [10.6, 92.35], [11.5, 92.5], [12.5, 92.7], [13.5, 92.7]],
  // Les Nicobar : Car Nicobar, puis la Grande Nicobar.
  [[9.25, 92.75], [9.2, 92.85], [9.1, 92.8], [9.15, 92.7]],
  [[7.2, 93.7], [7.1, 93.9], [6.8, 93.85], [6.9, 93.7]],
  // La pointe nord de Sumatra.
  [[5.6, 95.3], [5.55, 95.9], [5.25, 96.8], [5.2, 97.5], [4.6, 98.0], [3.5, 98.6], [3.5, 95.6], [4.6, 95.7], [5.3, 95.2]],
];
// Le golfe : la mer comprise dans ce polygone, fermé au sud de Dondra à Sumatra et à l'est par les Andaman et les Nicobar,
// et qui passe par l'intérieur des terres ailleurs.
const GOLFE: LatLon = [
  [5.92, 80.6], [5.6, 95.3], [6.9, 93.8], [9.2, 92.8], [10.5, 92.5], [13.7, 92.9], [16.0, 94.2], [20.0, 95.5], [24.5, 93.5], [24.5, 80.0],
  [10.3, 79.6], [10.3, 79.86], [9.83, 80.26], [8.0, 80.8],
];
// Le delta, de Farakka à la mer, entre la Hooghly et la Meghna.
const DELTA: LatLon = [
  [24.8, 87.95], [24.3, 90.0], [23.6, 91.0], [22.6, 91.25], [22.25, 90.65], [22.0, 90.3], [21.85, 89.8], [21.7, 89.2], [21.65, 88.7], [21.65, 88.05], [22.6, 87.95],
];
// Les fleuves, de l'amont à l'aval, par des villes sûres ; ils se rejoignent à Goalundo puis descendent par la Meghna.
const AVAL: LatLon = [[23.8, 89.75], [23.22, 90.65], [22.4, 90.7]];
const GANGE: LatLon = [
  [28.2, 78.6], [27.4, 79.6], [26.45, 80.33], [25.9, 81.0], [25.43, 81.85], [25.3, 83.0], [25.57, 83.98], [25.6, 85.15],
  [25.38, 86.47], [25.25, 87.0], [25.1, 87.6], [24.8, 87.9], [24.37, 88.6], [24.0, 89.2], ...AVAL,
];
const BRAHMAPOUTRE: LatLon = [
  [28.07, 95.33], [27.48, 94.9], [26.8, 94.2], [26.62, 92.8], [26.18, 91.75], [26.17, 90.6], [26.02, 89.97], [25.3, 89.7],
  [24.45, 89.7], ...AVAL,
];
const TERRES_PX = [CONTINENT, SRI_LANKA, ...ILES].map((poly) => poly.map(pt));


// Un masque raster, calculé une fois au chargement : la zone de chaque demi-pixel (remplissage par lignes),
// et sa distance au bord le plus proche (transformée de chanfrein). Le semis ne lit plus que deux tableaux.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: (readonly (readonly [number, number])[])[][]) {
  const zone = new Uint8Array(W * H);
  zones.forEach((polys, z) => {
    for (const poly of polys)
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

// 1 la terre ; puis, à part, 1 le golfe et 1 le delta.
const CARTE = aLaDemande(() => raster([TERRES_PX]));
const MASQUE_GOLFE = aLaDemande(() => raster([[GOLFE.map(pt)]]));
const MASQUE_DELTA = aLaDemande(() => raster([[DELTA.map(pt)]]));
const boiteDelta = ((pts) => [Math.min(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[1]))])(DELTA.map(pt)) as [number, number, number, number];
const dansLeCadre = (x: number, y: number) => x > 3 && x < 357 && y > 3 && y < 237;

/** Un fleuve : des points serrés le long de son cours, de la source à la mer. */
function fleuve(P: Pinceau, cours: LatLon) {
  P.trace(cours.map(pt), { pas: 1.6, r: 0.75, c: "bleu", t0: 0, t1: 0.4 });
}
// Les deux étiquettes, que la terre et l'eau laissent libres.
const [GX, GY] = pt([23.9, 82.0]), [BX, BY] = pt([13.6, 86.6]);
const libre = (x: number, y: number) => !(x > GX - 22 && x < GX + 22 && y > GY - 11 && y < GY + 4) && !(x > BX - 58 && x < BX + 58 && y > BY - 12 && y < BY + 4);

export const dessin: Dessin = (P) => {
  // L'Inde, le Bangladesh, le Myanmar, le Sri Lanka.
  P.etape("souffle");
  P.semer((x, y) => dansLeCadre(x, y) && CARTE().zone(x, y) === 1 && libre(x, y), [3, 3, 357, 237], {
    d: 1.1,
    r: 0.65,
    c: "gris",
    proba: (x, y) => 0.012 + 0.988 * Math.exp(-CARTE().bord(x, y) / 1.1),
    t: (x) => (0.3 * x) / 360,
  });
  // Le Gange, puis le Brahmapoutre.
  P.etape("goutte");
  fleuve(P, GANGE);
  P.texte(GX, GY, "Gange", { police: "sans", gras: true, taille: 12, c: "bleu" });
  P.etape("goutte");
  fleuve(P, BRAHMAPOUTRE);
  // Leur delta, le plus vaste du monde.
  P.etape("souffle");
  P.semer((x, y) => MASQUE_DELTA().zone(x, y) === 1 && CARTE().zone(x, y) === 1, boiteDelta, {
    d: 1.5,
    r: 0.6,
    c: "vert",
    proba: () => 0.6,
    t: (x) => (0.25 * (x - boiteDelta[0])) / (boiteDelta[2] - boiteDelta[0]),
  });
  // Le golfe qui les reçoit.
  P.etape("carillon");
  P.semer((x, y) => dansLeCadre(x, y) && CARTE().zone(x, y) === 0 && MASQUE_GOLFE().zone(x, y) === 1 && libre(x, y), [3, 3, 357, 237], {
    d: 3,
    r: 0.8,
    c: "bleu",
    proba: (x, y) => 0.3 + 0.7 * Math.exp(-CARTE().bord(x, y) / 6),
    t: (x, y) => 0.4 * Math.min(1, Math.hypot(x - BX, y - (BY - 70)) / 120),
  });
  P.texte(BX, BY, "golfe du Bengale", { police: "sans", gras: true, taille: 12, c: "rose" });
};

// Les fleuves coulent : une lueur descend leur cours ; le golfe ondule doucement.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "bleu") return [0, 0, 1, 1];
  if (p.e === 2 || p.e === 3) {
    const u = ((t * 0.5 + p.dt * 2.5) % 1) - 0.5;
    return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 0.004), 1];
  }
  return [0, 0.8 * Math.sin(t * 1.4 - p.y * 0.06), 1, 1];
};
