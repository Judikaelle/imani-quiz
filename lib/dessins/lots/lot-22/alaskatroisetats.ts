/* c4e3e3f9-cd9b-4509-82d4-20bd3e4f53a4 — Avec plus de 1,7 million de km², soit plus de trois fois la superficie de la France métropolitaine, quel est le plus vaste État des États-Unis ? → Alaska. À la même échelle : le Texas, la Californie et le Montana se posent l'un après l'autre, puis l'Alaska, plus vaste qu'eux trois réunis. */
import { aLaDemande, aplat, boite, dansPoly, distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "alaskatroisetats";
type XY = [number, number];
// Superficies totales (terres et eaux, Census Bureau), en km².
const KM2 = { alaska: 1723337, texas: 695662, californie: 423967, montana: 380831 };
// Projection simple : x suit la longitude × cos de la latitude moyenne de la forme, y l'opposé de la latitude (en degrés).
const projeter = (pts: number[][], latMoy: number): XY[] => pts.map(([lat, lon]) => [lon * Math.cos((latMoy * Math.PI) / 180), -lat]);
const aire = (pts: XY[]) => Math.abs(pts.reduce((s, [x, y], i) => s + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0)) / 2;
// Les contours, de mémoire, à partir de points sûrs (latitude, longitude).
const ALASKA = [
  [69.65, -141.0], [69.9, -143.5], [70.1, -145.8], [70.25, -147.5], [70.4, -148.8], [70.5, -150.5], [70.9, -152.3], [70.85, -153.9], [71.1, -155.0], [71.39, -156.48],
  [70.85, -158.5], [70.6, -160.0], [70.33, -161.8], [69.9, -162.9], [69.4, -163.2], [68.88, -166.2], [68.35, -166.8], [67.95, -165.5], [67.7, -164.5], [67.1, -163.7],
  [66.9, -162.6], [66.55, -163.8], [66.2, -164.7], [65.6, -168.1], [65.25, -166.4], [64.5, -165.4], [64.55, -163.0], [64.9, -161.2], [63.9, -160.8], [63.48, -162.04],
  [62.8, -164.6], [61.8, -166.1], [60.6, -164.8], [59.8, -162.2], [58.65, -162.2], [59.06, -160.4], [58.75, -158.5], [58.7, -157.0], [57.56, -157.58], [56.95, -158.6],
  [55.98, -160.5], [55.4, -162.0], [54.85, -163.4], [55.2, -162.7], [55.34, -160.5], [56.3, -158.4], [57.4, -156.3], [58.3, -154.2], [58.85, -153.25], [59.7, -153.6],
  [61.07, -151.13], [61.27, -150.5], [61.2, -149.9], [60.95, -149.2], [60.55, -151.26], [59.64, -151.55], [59.15, -151.9], [59.45, -150.3], [60.1, -149.44], [60.0, -148.3],
  [60.77, -148.68], [61.1, -146.3], [60.55, -145.75], [60.3, -144.5], [59.95, -141.4], [59.55, -139.7], [58.6, -137.6], [58.2, -136.6], [57.05, -135.33], [56.1, -134.65],
  [55.6, -133.6], [54.66, -132.69], [54.7, -130.6], [55.9, -130.0], [56.7, -131.8], [58.4, -133.4], [59.62, -135.15], [59.45, -136.4], [60.0, -137.5], [60.3, -139.0],
  [60.29, -140.93],
];
const KODIAK = [[58.1, -152.6], [57.8, -152.3], [57.5, -152.4], [57.1, -153.2], [56.95, -154.3], [57.2, -154.7], [57.6, -154.2], [57.9, -153.4]];
const ALEOUTIENNES = [[54.75, -164.2], [54.4, -165.3], [53.9, -166.5], [53.4, -168.0], [52.95, -169.8], [52.6, -171.6], [52.25, -173.6], [52.05, -175.3]];
const TEXAS = [
  [36.5, -103.04], [36.5, -100.0], [34.56, -100.0], [34.2, -99.0], [33.85, -97.0], [33.9, -95.5], [33.55, -94.04], [32.0, -94.04], [31.0, -93.6], [29.7, -93.84],
  [29.4, -94.75], [28.95, -95.3], [28.6, -95.95], [28.45, -96.4], [28.0, -97.05], [27.8, -97.3], [27.0, -97.4], [26.07, -97.2], [25.95, -97.15], [25.9, -97.5],
  [26.2, -98.2], [26.4, -99.0], [27.5, -99.5], [28.7, -100.5], [29.4, -100.9], [29.75, -101.4], [29.8, -102.0], [29.5, -102.7], [29.0, -103.15], [29.2, -103.6],
  [29.56, -104.37], [30.6, -104.9], [31.1, -105.6], [31.76, -106.5], [32.0, -106.62], [32.0, -103.06],
];
const CALIFORNIE = [
  [42.0, -124.2], [42.0, -120.0], [39.0, -120.0], [35.0, -114.63], [34.45, -114.35], [33.6, -114.53], [32.72, -114.72], [32.53, -117.12], [32.7, -117.25], [33.2, -117.38],
  [33.6, -117.9], [33.75, -118.4], [34.03, -118.55], [34.04, -118.95], [34.4, -119.7], [34.45, -120.47], [34.9, -120.65], [35.37, -120.86], [35.7, -121.3], [36.3, -121.9],
  [36.6, -121.9], [36.8, -121.8], [36.96, -122.05], [37.5, -122.5], [37.8, -122.5], [38.0, -123.0], [38.3, -123.05], [38.95, -123.74], [39.8, -123.85], [40.44, -124.41],
  [40.8, -124.2], [41.4, -124.07], [41.75, -124.2],
];
const MONTANA = [
  [49.0, -116.05], [49.0, -104.05], [45.0, -104.04], [45.0, -111.05], [44.48, -111.05], [44.56, -112.3], [44.45, -112.8], [44.97, -113.44], [45.69, -113.94], [46.0, -114.4],
  [46.63, -114.58], [47.0, -115.0], [47.46, -115.7], [47.95, -116.05],
];
// L'Alaska donne l'échelle : PX unités de toile par degré, posé en (AX, AY) pour son coin nord-ouest.
const PX = 8.4, AX = 8, AY = 24;
const LAT_AK = 62.5;
const akBrut = projeter(ALASKA, LAT_AK), koBrut = projeter(KODIAK, LAT_AK), alBrut = projeter(ALEOUTIENNES, LAT_AK);
const X_AK = Math.min(...akBrut.map((p) => p[0]), ...alBrut.map((p) => p[0])), Y_AK = Math.min(...akBrut.map((p) => p[1]));
const versToile = (pts: XY[], k: number, x0: number, y0: number, ox: number, oy: number): XY[] => pts.map(([x, y]) => [ox + (x - x0) * k, oy + (y - y0) * k]);
const AK = versToile(akBrut, PX, X_AK, Y_AK, AX, AY), KO = versToile(koBrut, PX, X_AK, Y_AK, AX, AY), ALE = versToile(alBrut, PX, X_AK, Y_AK, AX, AY);
/** L'aire de l'Alaska sur la toile (continent et Kodiak), et l'échelle d'un État qui y garde le rapport de sa superficie. */
export const AIRE_ALASKA = aire(AK) + aire(KO);
const etat = (pts: number[][], latMoy: number, km2: number, ox: number, oy: number) => {
  const brut = projeter(pts, latMoy);
  const k = Math.sqrt((AIRE_ALASKA * km2) / KM2.alaska / aire(brut));
  return versToile(brut, k, Math.min(...brut.map((p) => p[0])), Math.min(...brut.map((p) => p[1])), ox, oy);
};
// Les trois États, rangés comme sur la carte : le Montana au nord, la Californie à l'ouest, le Texas au sud-est.
export const TX = etat(TEXAS, 31, KM2.texas, 250, 126), CA = etat(CALIFORNIE, 37, KM2.californie, 186, 78), MT = etat(MONTANA, 46.7, KM2.montana, 254, 22);
/**
 * Un polygone rastérisé une fois, au chargement : « dedans » et la distance au bord, exacts près du bord (à moins de
 * MARGE), lus dans une grille d'un pixel ailleurs. Le semis appelle l'un et l'autre des centaines de milliers de fois.
 */
const MARGE = 14;
function masque(pts: readonly (readonly number[])[]) {
  const x0 = Math.floor(Math.min(...pts.map((p) => p[0]))) - 1, y0 = Math.floor(Math.min(...pts.map((p) => p[1]))) - 1;
  const w = Math.ceil(Math.max(...pts.map((p) => p[0]))) + 2 - x0, h = Math.ceil(Math.max(...pts.map((p) => p[1]))) + 2 - y0;
  const plein = new Uint8Array(w * h), pres = new Uint8Array(w * h);
  // Le dedans, ligne par ligne, au centre de chaque pixel.
  for (let j = 0; j < h; j++) {
    const yc = y0 + j + 0.5;
    const xs: number[] = [];
    for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
      const [xi, yi] = pts[i], [xk, yk] = pts[k];
      if (yi > yc !== yk > yc) xs.push(((xk - xi) * (yc - yi)) / (yk - yi) + xi);
    }
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil(xs[q] - x0 - 0.5)); i < w && x0 + i + 0.5 <= xs[q + 1]; i++) plein[j * w + i] = 1;
  }
  // Les pixels proches du bord : un échantillon tous les 7 le long de chaque côté, marqué à MARGE + 4 autour.
  const R = MARGE + 4;
  for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
    const n = Math.max(1, Math.ceil(Math.hypot(pts[i][0] - pts[k][0], pts[i][1] - pts[k][1]) / 7));
    for (let s = 0; s <= n; s++) {
      const cx = Math.floor(pts[k][0] + ((pts[i][0] - pts[k][0]) * s) / n - x0), cy = Math.floor(pts[k][1] + ((pts[i][1] - pts[k][1]) * s) / n - y0);
      for (let jj = Math.max(0, cy - R); jj <= Math.min(h - 1, cy + R); jj++) pres.fill(1, jj * w + Math.max(0, cx - R), jj * w + Math.min(w - 1, cx + R) + 1);
    }
  }
  const case_ = (x: number, y: number) => {
    const i = Math.floor(x - x0), j = Math.floor(y - y0);
    return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i;
  };
  return {
    dedans: (x: number, y: number) => {
      const q = case_(x, y);
      return q < 0 ? false : pres[q] ? dansPoly(x, y, pts) : plein[q] === 1;
    },
    bord: (x: number, y: number) => {
      const q = case_(x, y);
      return q >= 0 && pres[q] ? distBord(x, y, pts) : MARGE;
    },
  };
}
const centre = (pts: XY[]): XY => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
const ETATS: [XY[], string][] = [[TX, "TX"], [CA, "CA"], [MT, "MT"]];
const MASQUES = aLaDemande(() => ETATS.map(([pts]) => masque(pts))), M_AK = aLaDemande(() => masque(AK));
/** Un aplat (bord serré, dedans clairsemé), comme celui des pinceaux, mais lu dans le masque. */
const aplatVite = (P: Parameters<Dessin>[0], pts: XY[], m: ReturnType<typeof masque>, c: "gris" | "rose", fond: number, d: number, r: number, t?: (x: number, y: number) => number) =>
  P.semer(m.dedans, boite(pts), { d, r, c, proba: (x, y) => fond + (1 - fond) * Math.exp(-m.bord(x, y) / 2.5), ...(t ? { t } : {}) });
export const dessin: Dessin = (P) => {
  // Les trois États, un à un, à la même échelle.
  ETATS.forEach(([pts, code], k) => {
    P.etape("goutte");
    aplatVite(P, pts, MASQUES()[k], "gris", 0.25, 1.6, 0.7);
    P.trace(pts, { ferme: true, pas: 1.6, r: 0.6, c: "gris", t0: 0, t1: 0.2 });
    const [x, y] = centre(pts);
    P.texte(x, y, code, { police: "sans", gras: true, taille: 13, c: "encre" });
  });
  // L'Alaska, plus vaste qu'eux trois réunis.
  P.etape("carillon");
  aplatVite(P, AK, M_AK(), "rose", 0.3, 1.5, 0.72, (x) => (0.3 * (x - AX)) / 170);
  P.trace(AK, { ferme: true, pas: 1.5, r: 0.65, c: "rose", t0: 0, t1: 0.3 });
  aplat(P, KO, "rose", { d: 1.5, r: 0.72, fond: 0.5, bord: 2 });
  ALE.forEach(([x, y], k) => P.semer((px, py) => (px - x) ** 2 + ((py - y) / 0.6) ** 2 <= (2.2 - k * 0.12) ** 2, [x - 3, y - 3, x + 3, y + 3], { d: 1, r: 0.6, c: "rose", t0: 0.3, t1: 0.35 }));
  P.texte(176, 226, "Alaska > TX + CA + MT", { police: "sans", gras: true, taille: 17, c: "rose" });
};
// Les trois États s'allument tour à tour ; l'Alaska respire, de toute sa taille.
// L'État de chaque point gris se cherche une fois, puis se garde.
const SON_ETAT = new WeakMap<object, number>();
const etatDe = (p: { x: number; y: number }) => {
  let k = SON_ETAT.get(p);
  if (k === undefined) {
    k = ETATS.findIndex(([pts]) => dansPoly(p.x, p.y, pts) || distBord(p.x, p.y, pts) < 3);
    SON_ETAT.set(p, k);
  }
  return k;
};
export const vie: Vie = (p, _i, t) => {
  if (p.c === "gris") {
    const k = etatDe(p);
    return [0, 0, k === Math.floor(t * 1.2) % 3 ? 1.45 : 1, 1];
  }
  if (p.c === "rose") {
    const s = 0.018 * Math.sin(t * 1.4);
    return [(p.x - 94) * s, (p.y - 104) * s, 1, 1];
  }
  return [0, 0, 1, 1];
};
