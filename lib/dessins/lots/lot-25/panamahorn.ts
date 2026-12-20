/* 01bd2159-6061-4ffa-b1d4-4ba6c770d95c — Quel pays d'Amérique centrale est traversé par un canal interocéanique majeur, achevé en 1914, reliant l'Atlantique au Pacifique ? → Le Panama. Les deux Amériques : en gris le long détour d'une côte à l'autre par le cap Horn, puis en rose la route courte qui coupe par l'isthme de Panama. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "panamahorn";

// Projection simple (plate carrée) : x suit la longitude, y suit −latitude ; 2,05 unités par degré.
const K = 2.05;
const pr = (lat: number, lon: number): [number, number] => [180 + (lon + 80) * K, 3 + (50 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(([lat, lon]) => pr(lat, lon));

// Les deux Amériques d'un seul tenant, de mémoire, en (latitude, longitude) : du Labrador vers le sud par la côte
// atlantique, le cap Horn, puis vers le nord par la côte pacifique ; refermées par le nord hors du cadre.
const AMERIQUES = carte([
  [52, -56], [51.4, -57.2], [50.2, -61], [50.2, -66.5], [49.1, -67.6], [49.2, -65.5], [48.8, -64.2], [47.8, -64.6], [46.5, -64.6], [45.9, -62.7],
  [45.65, -61.9], [46.6, -61.05], [47.03, -60.45], [46.25, -59.85], [45.33, -61.0], [44.65, -63.57], [43.5, -65.7], [44.9, -67.0], [43.6, -70.2], [42.6, -70.7],
  [41.7, -70.0], [41.5, -71.3], [40.6, -73.9], [39.4, -74.4], [38.8, -75.1], [37.0, -76.0], [35.2, -75.5], [33.9, -78.0], [32.0, -80.9], [30.3, -81.4],
  [28.4, -80.6], [26.7, -80.0], [25.2, -80.4], [25.1, -81.1], [26.5, -82.0], [27.9, -82.7], [29.1, -83.1], [30.0, -84.2], [30.4, -86.5], [30.3, -88.5],
  [29.1, -89.2], [29.5, -92.3], [29.7, -94.0], [28.9, -95.3], [27.8, -97.2], [26.0, -97.2], [24.0, -97.7], [22.2, -97.8], [19.2, -96.1], [18.5, -94.5],
  [18.6, -91.8], [20.0, -90.4], [21.3, -89.8], [21.5, -87.1], [20.0, -87.4], [18.4, -88.0], [16.0, -88.7], [15.8, -86.0], [15.0, -83.2], [12.0, -83.7],
  [10.8, -83.6], [9.6, -82.6], [9.0, -81.3], [9.35, -79.9], [9.5, -78.8], [8.7, -77.4], [9.4, -75.7], [10.4, -75.5], [11.0, -74.8], [11.3, -74.2],
  [12.4, -71.7], [11.0, -71.5], [11.7, -70.2], [10.5, -68.0], [10.6, -66.9], [10.7, -62.0], [10.0, -61.8], [8.6, -60.5], [6.8, -58.2], [5.8, -55.2],
  [4.9, -52.3], [4.2, -51.6], [1.5, -50.0], [0.0, -50.0], [-1.45, -48.5], [-1.0, -46.0], [-2.5, -44.3], [-2.9, -41.5], [-3.7, -38.5], [-5.3, -35.4],
  [-7.15, -34.8], [-8.05, -34.9], [-10.9, -37.0], [-13.0, -38.5], [-15.0, -39.0], [-18.0, -39.6], [-20.3, -40.3], [-22.9, -42.0], [-23.0, -43.2], [-23.8, -45.4],
  [-25.5, -48.5], [-28.5, -48.8], [-30.0, -50.2], [-32.0, -52.1], [-33.7, -53.4], [-34.9, -55.0], [-34.9, -56.2], [-34.5, -58.4], [-35.4, -57.2], [-36.3, -56.7],
  [-38.0, -57.5], [-38.8, -62.3], [-41.0, -62.8], [-41.1, -65.0], [-42.5, -63.6], [-45.0, -65.6], [-46.5, -67.5], [-47.7, -65.9], [-50.0, -68.5], [-52.4, -68.4],
  [-53.0, -68.2], [-54.7, -65.2], [-55.0, -66.5], [-55.98, -67.27], [-55.0, -70.0], [-53.5, -73.5], [-52.0, -75.0], [-48.0, -75.5], [-46.5, -75.6], [-43.5, -74.0],
  [-41.5, -73.8], [-39.0, -73.3], [-37.0, -73.6], [-33.0, -71.7], [-30.0, -71.4], [-27.0, -70.8], [-23.6, -70.4], [-18.5, -70.3], [-17.0, -72.0], [-15.0, -75.5],
  [-12.0, -77.1], [-9.0, -78.6], [-6.0, -81.1], [-4.7, -81.3], [-2.2, -81.0], [0.0, -80.1], [1.5, -79.0], [4.0, -77.4], [7.0, -77.8], [7.5, -78.2],
  [8.3, -78.4], [8.95, -79.5], [8.0, -80.4], [7.2, -80.9], [8.2, -82.0], [8.0, -82.9], [9.8, -85.8], [11.0, -85.9], [13.0, -87.6], [13.5, -89.8],
  [14.0, -91.0], [14.6, -92.3], [16.2, -95.2], [15.7, -96.5], [16.8, -99.9], [18.0, -102.2], [19.1, -104.3], [20.6, -105.3], [21.5, -105.2], [23.2, -106.4],
  [25.0, -108.0], [27.9, -110.9], [29.5, -112.4], [31.8, -114.7], [30.0, -114.6], [28.0, -112.8], [26.0, -111.3], [24.2, -110.3], [22.9, -109.9], [24.5, -112.0],
  [26.7, -113.6], [27.8, -115.0], [30.0, -115.8], [31.9, -116.7], [32.6, -117.1], [34.0, -118.5], [34.4, -120.5], [36.6, -121.9], [37.8, -122.5], [38.3, -123.0],
  [40.4, -124.4], [42.0, -124.3], [46.2, -124.0], [48.4, -124.7], [50.0, -127.5], [50.8, -128.3], [52, -128.5],
]);
const ILES = [
  [[21.85, -84.95], [22.7, -83.6], [23.15, -82.4], [23.2, -80.9], [22.95, -79.6], [22.5, -78.4], [21.6, -77.0], [21.2, -75.8], [20.7, -74.5], [20.2, -74.15],
   [19.9, -75.3], [19.9, -76.8], [19.85, -77.7], [21.5, -78.6], [21.75, -79.9], [22.1, -81.0], [22.3, -81.6], [22.1, -82.8], [21.85, -84.0]], // Cuba
  [[19.9, -73.4], [19.75, -72.2], [19.8, -70.7], [19.6, -69.9], [19.2, -69.3], [18.6, -68.35], [18.45, -69.9], [18.2, -70.6], [17.65, -71.4], [18.2, -72.5],
   [18.3, -74.45], [18.65, -74.2], [18.6, -72.7], [19.45, -72.7]], // Hispaniola
  [[18.5, -78.3], [18.45, -76.3], [17.9, -76.2], [17.95, -77.2], [18.25, -78.35]], // la Jamaïque
  [[18.5, -67.2], [18.4, -65.6], [18.0, -65.6], [18.0, -67.2]], // Porto Rico
  [[51.64, -55.43], [50.4, -56.1], [49.8, -56.5], [49.25, -53.5], [48.65, -53.05], [47.52, -52.62], [46.65, -53.08], [47.4, -54.8], [46.9, -55.5],
   [47.6, -57.5], [47.62, -59.3], [48.5, -58.8], [49.5, -57.9], [50.8, -57.1]], // Terre-Neuve
].map((ile) => carte(ile as [number, number][]));

// D'une côte à l'autre sans canal : tout le tour de l'Amérique du Sud, par le cap Horn.
const PAR_LE_SUD = carte([
  [40.4, -73.6], [37, -72], [32, -70], [25, -62], [15, -50], [5, -38], [-5, -32.5], [-12, -35], [-22, -38.5], [-30, -46],
  [-37, -54], [-45, -61], [-50, -64.8], [-57.3, -66],
]);
const ET_REMONTER = carte([
  [-57.3, -66], [-57.3, -70], [-55, -75.5], [-50, -77.5], [-42, -76.5], [-35, -74.5], [-25, -72.5], [-18, -73], [-12, -79.5], [-5, -83],
  [2, -84], [8, -86.5], [12, -92], [15, -101], [18, -107.5], [22, -112.5], [27, -118], [32, -121.5], [37.7, -123.3],
]);
// Avec le canal : la mer des Caraïbes, l'isthme, puis le même chemin vers le nord.
const PAR_L_ISTHME = carte([
  [40.4, -73.6], [37, -72], [30, -71], [24, -69], [18.6, -67.75], [15, -72], [11.5, -77.5], [9.6, -79.85], [9.35, -79.9], [9.1, -79.7],
  [8.9, -79.55], [8.5, -79.4], [7.2, -79.6], [6.5, -80.8], [8, -86.5], [12, -92], [15, -101], [18, -107.5], [22, -112.5],
  [27, -118], [32, -121.5], [37.7, -123.3],
]);
const CANAL = carte([[9.35, -79.9], [9.1, -79.7], [8.9, -79.55]]);
const DEPART = pr(40.4, -73.6), ARRIVEE = pr(37.7, -123.3);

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
// 1 les terres ; 0 la mer.
const CARTE = aLaDemande(() => raster([[AMERIQUES, ...ILES]]));

// Une côte : des points serrés le long du contour, gardés dans le cadre.
function cote(P: Pinceau, anneau: Anneau, pas: number) {
  for (let i = 0; i < anneau.length; i++) {
    const [ax, ay] = anneau[i];
    const [bx, by] = anneau[(i + 1) % anneau.length];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / pas));
    for (let k = 0; k < n; k++) {
      const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n;
      if (x > 1 && x < 359 && y > 1.5 && y < 239) P.point(x, y, 0.62, "encre", (0.3 * y) / 240);
    }
  }
}
const DT = 0.4;

export const dessin: Dessin = (P) => {
  // Les deux Amériques, par leurs côtes, du nord au sud.
  P.etape("souffle");
  for (const a of [AMERIQUES, ...ILES]) cote(P, a, 1.5);
  P.semer((x, y) => x > 2 && x < 358 && y > 2 && y < 239 && CARTE().zone(x, y) > 0, [2, 2, 358, 239], {
    d: 2.2,
    r: 0.55,
    c: "encre",
    proba: (x, y) => (CARTE().bord(x, y) < 1.2 ? 0 : 0.05 + 0.5 * Math.exp(-CARTE().bord(x, y) / 2.5)),
    t: (_x, y) => (0.3 * y) / 240,
  });
  // Sans canal : on descend jusqu'au cap Horn…
  P.etape("goutte");
  P.point(DEPART[0], DEPART[1], 2.2, "encre");
  P.trace(PAR_LE_SUD, { pas: 3.2, r: 1.15, c: "gris", t0: 0, t1: DT });
  P.texte(214, 222, "cap Horn", { police: "sans", gras: true, taille: 12, c: "gris", aligne: "left" });
  // … et on remonte de l'autre côté.
  P.etape("goutte");
  P.trace(ET_REMONTER, { pas: 3.2, r: 1.15, c: "gris", t0: 0, t1: DT });
  P.point(ARRIVEE[0], ARRIVEE[1], 2.2, "encre", DT);
  // Avec le canal : on coupe par l'isthme de Panama.
  P.etape("carillon");
  P.trace(PAR_L_ISTHME, { pas: 3, r: 1.25, c: "rose", t0: 0, t1: DT });
  P.trace(CANAL, { pas: 0.9, r: 1.8, c: "rose", t0: 0.15, t1: 0.2 });
  P.texte(162, 101, "Panama", { police: "sans", gras: true, taille: 15, c: "rose", aligne: "right" });
};

// Un navire fait la route courte : une lueur file d'une côte à l'autre par le canal, sans fin.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose" || p.r > 1.5) return [0, 0, 1, 1];
  const u = Math.min(1, p.dt / DT);
  const d = u - ((t * 0.28) % 1.3) + 0.15;
  return [0, 0, 1 + 0.9 * Math.exp(-(d * d) / 0.002), 1];
};
