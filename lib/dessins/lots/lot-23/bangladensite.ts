/* 22956159-f2af-4770-89e0-7fb5c8e50dc0 — Parmi les pays de plus de 10 millions d'habitants, quel est le plus densément peuplé au monde ? → Le Bangladesh. La Grèce et le Bangladesh à la même échelle (131 957 et 147 570 km², le second à peine plus grand), puis 170 points dans le Bangladesh, un par million d'habitants. */
import { boite, dansPoly, distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "bangladensite";

type LatLon = [number, number][];
// Les contours, de mémoire, en (latitude, longitude) : la forme se reconnaît, l'aire est recalée ci-dessous.
const BANGLADESH: LatLon = [
  [26.62, 88.4], [26.35, 88.7], [26.3, 89.05], [26.2, 89.45], [25.95, 89.85], [25.3, 89.85], [25.18, 90.4], [25.18, 91.0], [25.15, 91.6], [25.1, 92.1],
  [24.9, 92.48], [24.5, 92.3], [24.2, 92.15], [24.2, 91.7], [24.05, 91.35], [23.6, 91.2], [23.2, 91.25], [23.08, 91.4], [22.98, 91.72], [23.15, 91.95],
  [23.45, 92.3], [23.0, 92.4], [22.4, 92.55], [21.95, 92.62], [21.3, 92.6], [21.2, 92.25], [20.75, 92.32], [21.45, 91.97], [22.3, 91.8], [22.6, 91.62],
  [22.8, 91.45], [22.7, 91.05], [22.4, 90.85], [22.1, 90.55], [21.82, 90.12], [21.85, 89.8], [21.72, 89.45], [21.65, 89.08], [22.1, 89.02], [22.6, 88.95],
  [23.05, 88.88], [23.55, 88.58], [23.85, 88.6], [24.15, 88.72], [24.3, 88.45], [24.45, 88.15], [24.8, 88.02], [25.05, 88.4], [25.25, 88.95], [25.6, 88.55],
  [25.9, 88.12], [26.3, 88.2],
];
const GRECE: LatLon[] = [
  // Le continent et le Péloponnèse.
  [
    [39.65, 20.0], [40.0, 20.6], [40.45, 21.0], [40.85, 21.0], [41.0, 21.6], [41.15, 22.4], [41.3, 22.9], [41.4, 23.6], [41.6, 24.4], [41.5, 25.2],
    [41.7, 26.1], [41.75, 26.35], [41.3, 26.6], [40.73, 26.03], [40.85, 25.6], [40.95, 25.0], [40.93, 24.4], [40.78, 23.85], [40.45, 23.9], [40.12, 24.38],
    [40.3, 23.82], [40.28, 23.75], [39.95, 23.95], [40.22, 23.6], [40.2, 23.48], [39.93, 23.7], [40.1, 23.3], [40.5, 23.0], [40.63, 22.93], [40.5, 22.65],
    [40.2, 22.6], [39.9, 22.68], [39.6, 22.95], [39.4, 23.15], [39.15, 23.32], [39.2, 23.05], [39.35, 22.95], [39.15, 22.85], [38.9, 22.65], [38.8, 22.95],
    [38.38, 23.55], [38.15, 23.95], [37.75, 24.05], [37.65, 24.02], [37.85, 23.75], [37.95, 23.6], [37.98, 23.35], [37.92, 23.0], [37.75, 23.15], [37.5, 23.45],
    [37.35, 23.25], [37.57, 22.8], [37.1, 22.85], [36.75, 23.05], [36.44, 23.2], [36.75, 22.8], [36.7, 22.55], [36.38, 22.48], [36.85, 22.2], [37.03, 22.1],
    [36.78, 21.95], [36.75, 21.7], [37.0, 21.65], [37.3, 21.65], [37.63, 21.32], [37.93, 21.12], [38.25, 21.73], [38.15, 22.15], [38.0, 22.6], [37.94, 22.9],
    [38.0, 22.98], [38.2, 22.75], [38.4, 22.4], [38.38, 21.85], [38.35, 21.45], [38.55, 21.1], [38.95, 20.75], [39.3, 20.4], [39.5, 20.25],
  ],
  // L'Eubée.
  [[39.0, 22.85], [39.03, 23.3], [38.85, 23.55], [38.6, 24.1], [38.25, 24.3], [38.0, 24.58], [38.1, 24.3], [38.3, 23.9], [38.47, 23.62], [38.7, 23.2], [38.85, 22.95]],
  // La Crète.
  [
    [35.62, 23.6], [35.27, 23.53], [35.2, 24.0], [35.2, 24.4], [34.99, 24.75], [34.92, 24.72], [34.95, 25.3], [35.0, 25.74], [35.0, 26.1], [35.3, 26.3],
    [35.2, 26.1], [35.19, 25.72], [35.34, 25.13], [35.37, 24.47], [35.52, 24.02], [35.6, 23.8],
  ],
];
// Les superficies (factCheckNote de la question) : 147 570 km² contre 131 957.
const KM2_BANGLADESH = 147570, KM2_GRECE = 131957;
// Une même échelle pour les deux : 0,25 px par km.
const K = 0.25;

const aire = (pts: readonly (readonly number[])[]) => {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  return Math.abs(a / 2);
};
/** Projette un pays en km, le recale sur sa superficie, puis le pose en pixels autour de (cx, cy). */
function poser(contours: LatLon[], lat0: number, km2: number, cx: number, cy: number): [number, number][][] {
  const c = Math.cos((lat0 * Math.PI) / 180);
  const km = contours.map((pts) => pts.map(([la, lo]): [number, number] => [lo * c * 111.32, -la * 110.57]));
  const f = Math.sqrt(km2 / km.reduce((s, pts) => s + aire(pts), 0));
  const [x0, y0, x1, y1] = boite(km.flat(), 0);
  return km.map((pts) => pts.map(([x, y]): [number, number] => [cx + (x - (x0 + x1) / 2) * f * K, cy + (y - (y0 + y1) / 2) * f * K]));
}
const GR = poser(GRECE, 38.5, KM2_GRECE, 98, 112);
const [BD] = poser([BANGLADESH], 23.7, KM2_BANGLADESH, 262, 108);
// La vérification : à l'écran, le rapport des aires est celui des superficies.
const rapport = aire(BD) / GR.reduce((s, pts) => s + aire(pts), 0);
if (Math.abs(rapport / (KM2_BANGLADESH / KM2_GRECE) - 1) > 0.001) throw new Error(`bangladensite : rapport des aires ${rapport}`);

const HABITANTS = 170, PAR_ETAPE = 10;

export const dessin: Dessin = (P) => {
  // La Grèce, pour l'échelle.
  P.etape("goutte");
  for (const pts of GR) {
    P.trace(pts, { ferme: true, pas: 1.3, r: 0.6, c: "gris", t0: 0, t1: 0.3 });
    // La distance au bord ne se calcule que pour les points retenus : c'est elle qui coûte.
    P.semer((x, y) => dansPoly(x, y, pts), boite(pts), { d: 4, r: 0.5, c: "gris", proba: (x, y) => (distBord(x, y, pts) > 1.5 ? 0.35 : 0) });
  }
  P.texte(98, 226, "Grèce", { police: "sans", gras: true, taille: 15, c: "gris" });
  // Le Bangladesh, à peine plus grand.
  P.etape("goutte");
  P.trace(BD, { ferme: true, pas: 1.3, r: 0.65, c: "encre", t0: 0, t1: 0.3 });
  // Ses habitants, un point par million, dix par dix.
  // Un masque par pixel remplace dansPoly : un point dont le pixel le trompe est à moins de 0,71 du bord, donc refusé de toute façon (> 2,6).
  const places: [number, number][] = [];
  const [x0, y0, x1, y1] = boite(BD, 0);
  const L = Math.ceil(x1 - x0) + 1, H = Math.ceil(y1 - y0) + 1;
  const masque = new Uint8Array(L * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) masque[j * L + i] = dansPoly(x0 + i + 0.5, y0 + j + 0.5, BD) ? 1 : 0;
  // Les habitants déjà placés, rangés par case de la taille de l'écart.
  let ecart = 7.5;
  let cases = new Map<number, [number, number][]>();
  const cle = (i: number, j: number) => j * 1000 + i;
  const ranger = (x: number, y: number) => {
    const k = cle(Math.floor(x / ecart), Math.floor(y / ecart));
    const liste = cases.get(k);
    if (liste) liste.push([x, y]);
    else cases.set(k, [[x, y]]);
  };
  const libre = (x: number, y: number) => {
    const ci = Math.floor(x / ecart), cj = Math.floor(y / ecart);
    for (let j = cj - 1; j <= cj + 1; j++)
      for (let i = ci - 1; i <= ci + 1; i++) for (const [a, b] of cases.get(cle(i, j)) ?? []) if ((x - a) ** 2 + (y - b) ** 2 < ecart * ecart) return false;
    return true;
  };
  let rates = 0;
  while (places.length < HABITANTS) {
    const x = x0 + P.rng() * (x1 - x0), y = y0 + P.rng() * (y1 - y0);
    if (masque[Math.floor(y - y0) * L + Math.floor(x - x0)] && libre(x, y) && distBord(x, y, BD) > 2.6) {
      places.push([x, y]);
      ranger(x, y);
      rates = 0;
    } else if (++rates > 3000) {
      ecart *= 0.95;
      cases = new Map();
      for (const [a, b] of places) ranger(a, b);
      rates = 0;
    }
  }
  places.sort((a, b) => a[1] - b[1]);
  for (let k = 0; k < HABITANTS; k += PAR_ETAPE) {
    const fin = k + PAR_ETAPE >= HABITANTS;
    P.etape(fin ? "carillon" : "tic");
    places.slice(k, k + PAR_ETAPE).forEach(([x, y], j) => P.point(x, y, 1.45, "rose", 0.012 * j));
    if (fin) P.texte(262, 226, "170 millions", { police: "sans", gras: true, taille: 16, c: "rose" });
  }
};

// La foule fourmille : chaque habitant bouge un peu, à son rythme.
export const vie: Vie = (p, i, t) => (p.c === "rose" ? [0.9 * Math.sin(t * 1.9 + i * 2.17), 0.9 * Math.cos(t * 1.6 + i * 1.31), 1, 1] : [0, 0, 1, 1]);
