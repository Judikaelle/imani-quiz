/* 940161c9-59cb-4f29-8885-c2559128f854 — Quelle mer est en réalité un lac salé, le plus grand plan d'eau intérieur du monde ? → La mer Caspienne. L'Allemagne, puis la Caspienne à la même échelle — 371 000 km² contre 357 600 —, un rivage fermé de tous côtés et une eau qui couvre autant que le pays. */
import { aplat, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geocaspienne";

// Contours de mémoire, en (longitude, latitude), sens indifférent.
const CASPIENNE: [number, number][] = [
  [47.0, 44.6], [47.3, 45.5], [47.8, 45.9], [48.6, 46.2], [49.4, 46.4], [50.3, 46.6], [51.2, 46.9], [51.9, 46.95], [53.0, 46.4], [53.2, 45.6],
  [52.5, 45.3], [51.6, 45.35], [51.3, 44.8], [50.3, 44.6], [50.7, 44.1], [51.2, 43.6], [51.9, 42.9], [52.5, 42.2], [52.8, 41.6], [52.9, 41.0],
  [53.0, 40.6], [52.8, 40.0], [53.1, 39.4], [53.6, 38.9], [53.9, 38.0], [53.9, 37.3], [54.0, 36.8], [53.0, 36.85], [52.0, 36.65], [51.0, 36.75],
  [50.0, 37.1], [49.4, 37.5], [48.9, 38.4], [48.9, 38.9], [49.3, 39.4], [49.5, 40.2], [50.4, 40.4], [49.6, 40.6], [49.4, 41.0], [48.6, 41.8],
  [48.3, 42.1], [47.5, 43.0], [47.6, 43.6], [47.0, 44.4],
];
const ALLEMAGNE: [number, number][] = [
  [8.3, 54.9], [8.65, 54.9], [9.43, 54.8], [9.9, 54.8], [10.13, 54.4], [11.1, 54.4], [10.75, 53.95], [12.1, 54.15], [13.0, 54.4], [13.4, 54.65],
  [13.7, 54.3], [14.2, 53.9], [14.4, 53.3], [14.6, 52.6], [14.7, 52.0], [14.9, 51.4], [15.0, 51.1], [14.8, 50.85], [14.3, 50.9], [13.5, 50.65],
  [12.9, 50.45], [12.2, 50.3], [12.1, 50.15], [12.5, 49.75], [13.0, 49.3], [13.8, 48.75], [13.4, 48.55], [12.9, 48.2], [13.0, 47.75], [12.9, 47.5],
  [12.2, 47.6], [11.0, 47.4], [10.2, 47.27], [9.7, 47.55], [9.2, 47.66], [8.6, 47.65], [7.6, 47.57], [7.55, 48.1], [7.8, 48.6], [8.2, 48.97],
  [7.4, 49.15], [7.0, 49.2], [6.4, 49.47], [6.5, 49.8], [6.1, 50.1], [6.4, 50.35], [6.05, 50.75], [5.87, 51.05], [6.1, 51.2], [5.95, 51.75],
  [6.8, 51.95], [7.05, 52.25], [7.0, 52.6], [7.2, 53.25], [7.3, 53.65], [8.1, 53.55], [8.7, 53.87], [8.9, 54.15], [8.6, 54.35], [9.0, 54.5],
  [8.6, 54.9],
];
// Les superficies : 371 000 km² pour la Caspienne (1995), 357 600 km² pour l'Allemagne.
const KM2 = { caspienne: 371_000, allemagne: 357_600 };

/** En kilomètres, dans une projection simple : x ∝ longitude × cos(latitude moyenne), y ∝ −latitude. */
const enKm = (pts: [number, number][]): [number, number][] => {
  const c = Math.cos((pts.reduce((s, p) => s + p[1], 0) / pts.length) * (Math.PI / 180));
  return pts.map(([lon, lat]) => [lon * c * 111.2, -lat * 111.2]);
};
const aire = (pts: [number, number][]) => {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  return Math.abs(a / 2);
};
// Une même échelle pour les deux, chaque contour retouché à peine pour que son aire soit sa vraie superficie.
const KM_PAR_PX = 6;
const placer = (pts: [number, number][], km2: number, cx: number, bas: number): [number, number][] => {
  const km = enKm(pts);
  const f = Math.sqrt(km2 / aire(km));
  if (Math.abs(f - 1) > 0.05) throw new Error(`geocaspienne : un contour s'écarte de ${(100 * (f - 1)).toFixed(1)} % de sa superficie`);
  const xs = km.map((p) => p[0]), ys = km.map((p) => p[1]);
  const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = Math.max(...ys);
  return km.map(([x, y]) => [cx + ((x - mx) * f) / KM_PAR_PX, bas + ((y - my) * f) / KM_PAR_PX]);
};
const CASP = placer(CASPIENNE, KM2.caspienne, 108, 206);
const ALL = placer(ALLEMAGNE, KM2.allemagne, 256, 196);
const rapport = aire(CASP) / aire(ALL);
if (Math.abs(rapport / (KM2.caspienne / KM2.allemagne) - 1) > 0.005) throw new Error(`geocaspienne : rapport des aires ${rapport}`);

export const dessin: Dessin = (P) => {
  // L'Allemagne, pour l'échelle.
  P.etape("souffle");
  aplat(P, ALL, "gris", { d: 1.7, r: 0.7, fond: 0.22, bord: 2.5 });
  P.trace(ALL, { ferme: true, pas: 1.7, r: 0.8, c: "gris", t0: 0, t1: 0.3 });
  P.texte(256, 226, "Allemagne", { police: "sans", gras: true, taille: 16, c: "gris" });
  // Le rivage de la Caspienne : fermé de tous côtés.
  P.etape("goutte");
  P.trace(CASP, { ferme: true, pas: 1.6, r: 0.85, c: "encre", t0: 0, t1: 0.35 });
  // L'eau, qui couvre autant que le pays : la réponse.
  P.etape("carillon");
  aplat(P, CASP, "bleu", { d: 1.7, r: 0.7, fond: 0.28, bord: 3, t: (_x, y) => (0.3 * (y - 14)) / 192 });
  P.texte(108, 226, "mer Caspienne", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// La houle traverse la Caspienne du nord au sud ; l'Allemagne ne bouge pas.
export const vie: Vie = vies.vague({ axe: "y", filtre: (p) => p.c === "bleu", v: 45, ampl: 0.6, large: 120, long: 240 });
