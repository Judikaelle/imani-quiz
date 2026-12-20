/* b919139f-62fc-4449-8131-345c6de2a0b5 — Quel canal artificiel, achevé en 1869, relie la mer Méditerranée à la mer Rouge en traversant l'Égypte ? → Le canal de Suez. La carte de l'Europe à l'Inde : en gris le long tour de l'Afrique par le cap de Bonne-Espérance, puis en rose la route courte par la Méditerranée, le canal de Suez et la mer Rouge. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "suezdetour";

// Projection simple (plate carrée, près de l'équateur) : x suit la longitude, y suit −latitude ; 2,7 unités par degré.
const K = 2.7;
const pr = (lat: number, lon: number): [number, number] => [180 + (lon - 32) * K, 3 + (44.5 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(([lat, lon]) => pr(lat, lon));

// Les contours, de mémoire, en (latitude, longitude). L'Afrique, de Tanger dans le sens des aiguilles d'une montre.
const AFRIQUE = carte([
  [35.8, -5.9], [35.9, -5.3], [35.2, -2.9], [35.7, -0.6], [36.8, 3.0], [36.9, 8.0], [37.3, 9.8], [37.05, 11.0], [35.8, 10.6], [34.7, 10.8],
  [33.8, 10.3], [33.2, 11.5], [32.9, 13.2], [32.4, 15.2], [31.2, 16.6], [30.3, 19.0], [30.8, 20.1], [32.1, 20.0], [32.8, 21.8], [32.7, 23.0],
  [32.0, 24.0], [31.6, 25.2], [31.0, 28.0], [31.2, 29.9], [31.5, 30.4], [31.5, 31.8], [31.27, 32.3], [29.95, 32.55], [29.6, 32.35], [29.0, 32.65],
  [28.35, 33.1], [27.25, 33.8], [25.07, 34.9], [23.9, 35.6], [22.0, 36.9], [19.6, 37.2], [18.0, 38.6], [15.6, 39.45], [13.0, 42.7], [11.6, 43.1],
  [10.4, 45.0], [11.3, 49.2], [11.83, 51.28], [10.4, 51.4], [8.0, 49.8], [5.35, 48.5], [2.04, 45.34], [-0.36, 42.54], [-2.27, 40.9], [-4.05, 39.67],
  [-6.8, 39.3], [-10.68, 40.6], [-15.0, 40.7], [-16.2, 39.9], [-17.9, 36.9], [-19.8, 34.85], [-21.5, 35.4], [-23.87, 35.5], [-25.97, 32.6], [-29.85, 31.05],
  [-33.0, 27.9], [-33.96, 25.6], [-34.2, 22.1], [-34.83, 20.0], [-34.36, 18.47], [-33.92, 18.42], [-33.0, 17.9], [-28.6, 16.45], [-26.65, 15.15], [-22.95, 14.5],
  [-18.4, 12.0], [-12.58, 13.4], [-8.8, 13.2], [-6.0, 12.3], [-4.8, 11.85], [-0.63, 8.7], [0.4, 9.45], [4.05, 9.7], [4.3, 6.1], [6.45, 3.4],
  [5.55, -0.2], [4.75, -2.1], [5.3, -4.0], [4.37, -7.7], [6.3, -10.8], [8.5, -13.2], [9.5, -13.7], [11.85, -15.6], [14.7, -17.5], [16.0, -16.5],
  [18.1, -16.0], [20.8, -17.05], [24.0, -15.8], [26.1, -14.5], [27.9, -12.9], [30.4, -9.6], [31.5, -9.8], [33.6, -7.6], [34.0, -6.8], [35.2, -6.15],
]);
const MADAGASCAR = carte([
  [-12.0, 49.3], [-15.3, 50.2], [-18.1, 49.4], [-21.2, 48.4], [-25.0, 47.1], [-25.6, 45.15], [-23.4, 43.6], [-20.3, 44.3], [-16.2, 44.4], [-15.7, 46.3], [-13.5, 48.2],
]);
// L'Eurasie, du golfe de Gascogne au Myanmar, refermée par le nord et l'est hors du cadre.
const EURASIE = carte([
  [47, -1.3], [44.5, -1.25], [43.5, -1.5], [43.4, -3.8], [43.55, -5.8], [43.75, -7.7], [43.2, -9.3], [42.0, -8.9], [40.0, -8.9], [38.7, -9.5],
  [38.45, -8.9], [37.95, -8.85], [37.0, -8.95], [37.15, -7.4], [36.8, -6.4], [36.0, -5.6], [36.15, -5.35], [36.7, -4.4], [36.75, -2.2], [37.6, -0.7],
  [38.7, 0.2], [39.4, -0.3], [40.5, 0.6], [41.2, 1.5], [41.6, 2.6], [42.3, 3.2], [43.2, 3.1], [43.3, 5.4], [43.1, 6.2], [43.7, 7.4],
  [44.4, 8.9], [44.0, 10.0], [43.0, 10.5], [42.4, 11.2], [41.2, 13.0], [40.6, 14.4], [40.0, 15.6], [38.9, 16.2], [37.95, 15.65], [38.4, 16.6],
  [39.0, 17.1], [40.4, 17.2], [39.8, 18.4], [40.6, 18.0], [41.1, 16.9], [41.9, 16.0], [42.4, 14.5], [43.6, 13.5], [44.4, 12.3], [45.4, 12.3],
  [45.7, 13.7], [44.5, 14.8], [43.5, 16.4], [42.6, 18.1], [41.9, 19.4], [40.4, 19.4], [39.6, 20.1], [38.3, 21.1], [37.0, 21.6], [36.4, 22.5],
  [37.5, 23.1], [38.0, 24.0], [38.9, 22.8], [40.0, 22.6], [40.6, 23.0], [40.9, 24.4], [40.9, 26.0], [40.3, 26.3], [39.5, 26.1], [38.3, 26.3],
  [37.0, 27.4], [36.7, 28.2], [36.2, 29.6], [36.9, 30.7], [36.5, 32.0], [36.0, 32.8], [36.8, 34.6], [36.6, 36.2], [35.5, 35.8], [34.4, 35.8],
  [33.9, 35.5], [32.8, 35.0], [32.1, 34.8], [31.5, 34.45], [31.13, 33.8], [31.25, 32.33], [29.95, 32.58], [29.6, 32.7], [29.05, 33.1], [28.24, 33.62],
  [27.73, 34.25], [28.5, 34.5], [29.5, 34.93], [29.4, 35.0], [28.1, 34.75], [27.0, 35.6], [25.0, 37.2], [23.0, 38.8], [21.5, 39.15], [19.0, 40.8],
  [17.0, 42.4], [15.5, 42.8], [13.6, 43.3], [12.7, 43.5], [12.8, 45.0], [14.0, 48.5], [15.2, 50.5], [16.5, 52.2], [17.0, 54.1], [17.5, 55.4],
  [18.5, 56.6], [20.4, 58.5], [22.5, 59.8], [23.6, 58.6], [24.35, 56.75], [25.6, 56.3], [26.4, 56.4], [25.3, 55.3], [24.4, 54.4], [24.1, 52.6],
  [24.6, 51.3], [25.3, 51.6], [26.15, 51.25], [25.4, 50.8], [26.4, 50.1], [27.0, 49.6], [28.3, 48.6], [29.4, 48.0], [30.0, 48.5], [30.0, 49.5],
  [29.2, 50.6], [28.9, 50.8], [27.8, 51.6], [27.2, 52.6], [26.6, 54.5], [27.0, 56.0], [27.2, 56.3], [26.8, 57.0], [25.65, 57.8], [25.3, 60.6],
  [25.1, 62.3], [25.3, 64.5], [24.8, 67.0], [24.0, 67.5], [23.5, 68.4], [22.8, 69.3], [22.3, 69.0], [21.6, 69.6], [20.8, 70.6], [21.8, 72.15],
  [22.3, 72.6], [21.2, 72.8], [19.0, 72.8], [15.5, 73.8], [12.9, 74.85], [11.25, 75.78], [9.95, 76.25], [8.08, 77.55], [8.8, 78.15], [9.3, 79.3],
  [10.3, 79.85], [13.1, 80.3], [15.8, 80.9], [17.7, 83.3], [19.8, 85.8], [20.3, 86.7], [21.6, 87.5], [22.0, 88.5], [21.8, 90.0], [22.6, 91.5],
  [22.3, 91.8], [21.0, 92.3], [20.1, 92.9], [18.5, 94.3], [16.0, 94.2], [16.5, 96.2], [16.5, 97.6], [15.0, 97.8], [12.0, 98.6], [10.0, 98.5],
  [8.0, 98.3], [5.0, 102], [47, 102],
]);
// Les mers fermées, en creux dans l'Eurasie ; les îles, en plus.
const MER_NOIRE = carte([
  [47, 30.5], [46.5, 30.7], [45.2, 29.7], [44.2, 28.65], [43.2, 27.9], [42.5, 27.5], [41.6, 28.1], [41.2, 29.1], [41.3, 31.4], [42.0, 33.3],
  [42.02, 35.1], [41.3, 36.35], [41.0, 37.9], [41.0, 39.7], [41.6, 41.6], [42.1, 41.65], [43.0, 41.0], [43.6, 39.7], [44.7, 37.8], [45.3, 36.6],
  [44.4, 34.0], [44.6, 33.5], [45.3, 32.5], [46.2, 32.0], [47, 31.5],
]);
const CASPIENNE = carte([
  [47.0, 51.8], [46.9, 49.5], [45.8, 47.6], [44.3, 47.2], [43.0, 47.5], [42.05, 48.3], [40.6, 49.6], [40.4, 50.35], [39.5, 49.3], [38.4, 48.9],
  [37.4, 49.6], [36.7, 51.0], [36.9, 53.9], [38.8, 53.3], [40.0, 53.0], [41.0, 52.8], [42.5, 52.6], [43.6, 51.2], [44.5, 50.3], [45.3, 52.5], [46.7, 53.2],
]);
const ILES = [
  [[38.3, 12.4], [38.25, 15.45], [37.0, 15.3], [36.7, 15.1], [37.1, 13.5], [37.6, 12.5]], // la Sicile
  [[41.25, 9.2], [40.9, 9.7], [39.2, 9.6], [38.9, 8.6], [39.9, 8.4], [40.9, 8.2]], // la Sardaigne
  [[43.0, 9.4], [42.0, 9.55], [41.4, 9.2], [41.9, 8.6], [42.6, 8.7]], // la Corse
  [[35.5, 23.6], [35.3, 26.3], [35.0, 26.2], [35.2, 24.0]], // la Crète
  [[35.6, 34.6], [35.0, 34.0], [34.6, 33.0], [35.1, 32.3], [35.4, 33.5]], // Chypre
  [[9.8, 80.2], [8.5, 81.3], [7.0, 81.9], [6.0, 81.2], [6.0, 80.2], [7.2, 79.8], [8.5, 79.9]], // Ceylan
].map((ile) => carte(ile as [number, number][]));

// Les deux routes de l'Europe à l'Inde, du même point au même port (Bombay). Sans le canal : tout le tour de l'Afrique,
// par le cap de Bonne-Espérance et le canal du Mozambique.
const PAR_LE_CAP = carte([
  [44.3, -10], [40, -11.5], [36, -12], [30, -14], [25, -17.5], [20.8, -19], [14.7, -19.8], [10, -17.5], [4, -12], [0, -6],
  [-8, 2], [-18, 8], [-28, 13], [-35.6, 18.5], [-36, 22], [-35, 26.5], [-32.5, 30.5], [-29, 33.5], [-25, 37], [-20, 41],
  [-15, 42.5], [-11, 43.5], [-5, 46], [2, 53], [10, 62], [16, 68], [18.95, 72.6],
]);
// Avec le canal : Gibraltar, la Méditerranée jusqu'à Port-Saïd…
const VERS_PORT_SAID = carte([
  [44.3, -10], [40, -10.5], [37, -9.8], [36.1, -7], [35.95, -5.5], [36.4, -2], [37.3, 3], [37.8, 7], [37.6, 11.4], [36, 14],
  [34.5, 19], [33.5, 25], [32, 29.5], [31.45, 32.31],
]);
// … le canal, de Port-Saïd à Suez…
const CANAL = carte([[31.45, 32.31], [31.27, 32.31], [30.6, 32.33], [29.95, 32.56]]);
// … puis la mer Rouge, le golfe d'Aden et la mer d'Arabie.
const VERS_BOMBAY = carte([
  [29.95, 32.56], [29.0, 32.85], [28.3, 33.35], [27.4, 34.1], [25, 36], [20, 38.6], [15, 41.3], [12.6, 43.4], [12.5, 45], [12.5, 48.5],
  [13.3, 52], [15.5, 60], [18.95, 72.6],
]);
const BOMBAY = pr(18.95, 72.8);

// Un masque raster, calculé une fois au chargement : la zone de chaque demi-unité (remplissage par lignes, pair-impair,
// donc les mers fermées font des creux), et sa distance à la côte la plus proche (transformée de chanfrein).
type Anneau = readonly (readonly [number, number])[];
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: Anneau[][]) {
  const zone = new Uint8Array(W * H);
  zones.forEach((anneaux, z) => {
    for (let j = 0; j < H; j++) {
      const y = (j + 0.5) / RES;
      const xs: number[] = [];
      for (const poly of anneaux)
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
// 1 l'Afrique, 2 l'Eurasie ; 0 la mer.
const CARTE = aLaDemande(() => raster([[AFRIQUE, MADAGASCAR], [EURASIE, MER_NOIRE, CASPIENNE, ...ILES]]));

// Les étiquettes, que la terre laisse libres.
const libre = (x: number, y: number) => !(x > 136 && x < 178 && y > 44 && y < 60);

// Une route en pointillé, régulière, révélée de son départ à son arrivée.
const DT = 0.4;
function route(P: Pinceau, pts: [number, number][], c: "rose" | "gris", r: number, pas: number) {
  P.trace(pts, { pas, r, c, t0: 0, t1: DT });
}

// Une côte : des points serrés le long du contour, gardés dans le cadre ; ils naissent d'ouest en est.
function cote(P: Pinceau, anneau: Anneau, pas: number) {
  for (let i = 0; i < anneau.length; i++) {
    const [ax, ay] = anneau[i];
    const [bx, by] = anneau[(i + 1) % anneau.length];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / pas));
    for (let k = 0; k < n; k++) {
      const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n;
      if (x > 1 && x < 359 && y > 1 && y < 239 && libre(x, y)) P.point(x, y, 0.62, "encre", (0.3 * x) / 360);
    }
  }
}

export const dessin: Dessin = (P) => {
  // Les terres : l'Europe et l'Asie, l'Afrique, par leurs côtes.
  P.etape("souffle");
  for (const a of [AFRIQUE, MADAGASCAR, EURASIE, MER_NOIRE, CASPIENNE, ...ILES]) cote(P, a, 1.5);
  P.semer((x, y) => x > 2 && x < 358 && y > 1 && y < 239 && CARTE().zone(x, y) > 0 && libre(x, y), [2, 1, 358, 239], {
    d: 2.2,
    r: 0.55,
    c: "encre",
    proba: (x, y) => (CARTE().bord(x, y) < 1.2 ? 0 : 0.05 + 0.5 * Math.exp(-CARTE().bord(x, y) / 2.5)),
    t: (x) => (0.3 * x) / 360,
  });
  // Sans canal : tout le tour de l'Afrique.
  P.etape("goutte");
  route(P, PAR_LE_CAP, "gris", 1.2, 3.2);
  P.point(BOMBAY[0], BOMBAY[1], 2.4, "encre");
  // Avec lui : par la Méditerranée…
  P.etape("goutte");
  route(P, VERS_PORT_SAID, "rose", 1.25, 3.2);
  // … le canal de Suez, et la mer Rouge.
  P.etape("carillon");
  P.trace(CANAL, { pas: 1.1, r: 1.7, c: "rose", t0: 0, t1: 0.1 });
  P.cercle(CANAL[2][0], CANAL[2][1], 6, { pas: 1.6, r: 0.8, c: "rose", t0: 0, t1: 0.15 });
  route(P, VERS_BOMBAY, "rose", 1.25, 3.2);
  P.texte(175, 52, "Suez", { police: "sans", gras: true, taille: 15, c: "rose", aligne: "right" });
};

// Un navire fait la route courte : une lueur passe de l'Europe à l'Inde par la Méditerranée et le canal.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose" || p.r > 1.5 || p.r < 1) return [0, 0, 1, 1];
  const u = (p.e - 3 + Math.min(1, p.dt / DT)) / 2;
  const d = u - ((t * 0.2) % 1.25) + 0.1;
  return [0, 0, 1 + 0.9 * Math.exp(-(d * d) / 0.0015), 1];
};
