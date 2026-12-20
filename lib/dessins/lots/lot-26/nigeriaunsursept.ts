/* 231f45ac-d515-4915-8b34-f1b4343924f0 — Quel est le pays le plus peuplé d'Afrique ? → Le Nigeria. La carte de l'Afrique et, à côté, sept personnes : six en gris, puis la septième en rose, en même temps que le Nigeria sur la carte — plus d'un Africain sur sept y vit. */
import { aLaDemande, forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "nigeriaunsursept";

type LatLon = [number, number];
// Projection sinusoïdale : x suit (longitude − 17°) × cos de la latitude, y suit −latitude.
const K = 2.8, X0 = 104, Y0 = 20, LAT_HAUT = 37.35;
const pr = ([lat, lon]: LatLon): [number, number] => [X0 + (lon - 17) * Math.cos((lat * Math.PI) / 180) * K, Y0 + (LAT_HAUT - lat) * K];

// L'Afrique, de mémoire, en (latitude, longitude), de Tanger vers l'est.
const AFRIQUE: LatLon[] = [
  [35.8, -5.9], [35.2, -2.9], [35.1, -2.2], [35.7, -0.6], [36.5, 1.3], [36.8, 3.0], [36.75, 5.08], [36.9, 6.9], [36.95, 8.7], [37.3, 9.8],
  [37.1, 11.0], [36.4, 10.6], [35.8, 10.65], [34.7, 10.8], [33.9, 10.1], [33.6, 10.9], [33.1, 11.5], [32.9, 13.2], [32.4, 15.1], [31.2, 16.6],
  [30.4, 18.6], [30.8, 20.0], [32.1, 20.1], [32.8, 21.6], [32.9, 22.6], [32.1, 24.0], [31.6, 25.1], [31.3, 27.2], [31.2, 29.9], [31.5, 31.8],
  [31.26, 32.3], [30.0, 32.55], [29.0, 32.7], [27.25, 33.8], [26.1, 34.3], [25.0, 34.95], [24.0, 35.5], [22.0, 36.9], [19.6, 37.2], [18.0, 38.6],
  [15.6, 39.5], [13.0, 42.6], [12.6, 43.3], [11.6, 43.1], [11.35, 43.5], [10.45, 45.0], [11.28, 49.2], [11.8, 51.2], [10.4, 51.4], [7.98, 49.8],
  [5.35, 48.5], [2.0, 45.3], [-0.4, 42.5], [-2.3, 40.9], [-4.0, 39.7], [-6.8, 39.3], [-10.3, 40.4], [-15.0, 40.7], [-17.9, 36.9], [-19.8, 34.9],
  [-22.0, 35.5], [-23.9, 35.5], [-25.05, 33.6], [-25.9, 32.6], [-28.8, 32.1], [-29.9, 31.0], [-31.6, 29.5], [-33.0, 27.9], [-34.0, 25.6], [-34.2, 22.1],
  [-34.8, 20.0], [-34.4, 18.5], [-33.9, 18.4], [-33.0, 17.95], [-30.0, 17.2], [-28.6, 16.5], [-26.6, 15.2], [-22.9, 14.5], [-20.0, 13.2], [-17.3, 11.8],
  [-15.2, 12.1], [-12.4, 13.5], [-8.8, 13.2], [-6.0, 12.3], [-4.8, 11.85], [-3.4, 10.65], [-1.5, 9.2], [-0.65, 8.7], [0.4, 9.45], [2.0, 9.8],
  [3.9, 9.5], [4.5, 8.6], [4.4, 7.0], [4.3, 6.1], [5.2, 5.1], [6.1, 4.4], [6.4, 3.4], [6.3, 1.2], [5.6, -0.2], [4.74, -2.09],
  [5.3, -4.0], [4.4, -7.5], [6.3, -10.8], [8.5, -13.2], [9.5, -13.7], [10.9, -15.0], [12.6, -16.75], [13.45, -16.6], [14.7, -17.5], [16.0, -16.5],
  [18.1, -16.0], [20.8, -17.05], [23.7, -15.9], [26.1, -14.5], [27.9, -12.9], [28.8, -11.0], [29.6, -10.0], [30.4, -9.6], [31.5, -9.8], [32.3, -9.2],
  [33.6, -7.6], [34.0, -6.8],
];
// Le Nigeria : la côte, le Cameroun, le lac Tchad, le Niger, le Bénin.
const NIGERIA: LatLon[] = [
  [6.37, 2.7], [6.45, 3.4], [6.1, 4.4], [5.2, 5.1], [4.3, 6.1], [4.4, 7.0], [4.5, 8.0], [4.6, 8.6], [5.9, 9.4], [6.6, 10.6], [7.1, 11.3],
  [8.0, 11.9], [8.8, 12.4], [9.5, 13.1], [10.3, 13.8], [11.0, 13.9], [11.8, 14.6], [12.6, 14.5], [13.1, 14.1], [13.6, 13.4], [13.1, 12.2],
  [12.9, 10.8], [13.3, 9.0], [13.2, 7.8], [13.7, 6.5], [13.9, 5.0], [13.6, 4.1], [13.0, 3.6], [11.7, 3.6], [10.0, 3.4], [9.1, 2.7], [8.0, 2.7], [7.0, 2.75],
];
const P_AFR = AFRIQUE.map(pr), P_NIG = NIGERIA.map(pr);

// Un masque raster, calculé une fois : la zone de chaque demi-pixel (remplissage par lignes), et sa distance au bord (chanfrein).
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
// 1 : le reste de l'Afrique ; 2 : le Nigeria.
const CARTE = aLaDemande(() => raster([P_AFR, P_NIG]));
const boite = (pts: [number, number][]): [number, number, number, number] => [
  Math.min(...pts.map((p) => p[0])) - 1, Math.min(...pts.map((p) => p[1])) - 1, Math.max(...pts.map((p) => p[0])) + 1, Math.max(...pts.map((p) => p[1])) + 1,
];

// Sept personnes en rang ; la première, la plus proche de la carte, viendra en dernier.
const CY = 122;
const GENS: [number, number][] = Array.from({ length: 7 }, (_, k): [number, number] => [222 + k * 20.5, CY]);
// Une silhouette : la tête, puis le buste aux épaules arrondies, un peu plus étroit vers le bas.
const personne = (x: number, y: number) => (px: number, py: number) => {
  if ((px - x) ** 2 + (py - (y - 18)) ** 2 <= 5.4 * 5.4) return true;
  const haut = y - 10;
  if (py < haut || py > y + 20) return false;
  const large = py < haut + 5 ? 3.6 + Math.sqrt(25 - (haut + 5 - py) ** 2) : 8.6 - (1.4 * (py - haut - 5)) / 25;
  return Math.abs(px - x) <= large;
};
const [NX, NY] = pr([9.1, 8.7]);

export const dessin: Dessin = (P) => {
  // Le décor : l'Afrique, un bord gris et un dedans pâle ; le Nigeria y est en creux.
  P.semer((x, y) => CARTE().zone(x, y) === 1, boite(P_AFR), {
    d: 1.2,
    r: (x, y) => (CARTE().bord(x, y) < 1.1 ? 0.62 : 0.55),
    c: (x, y) => (CARTE().bord(x, y) < 1.1 ? "gris" : "pale"),
    proba: (x, y) => (CARTE().bord(x, y) < 1.1 ? 0.9 : 0.16),
  });
  // Six personnes, de droite à gauche.
  for (let k = 6; k >= 1; k--) {
    P.etape("tic");
    const [x, y] = GENS[k];
    forme(P, personne(x, y), [x - 9, y - 24, x + 9, y + 21], "gris", { d: 1.1, r: 0.62, fond: 0.35, e: 1.3 });
  }
  // La septième : le Nigeria.
  P.etape("carillon");
  const [x, y] = GENS[0];
  forme(P, personne(x, y), [x - 9, y - 24, x + 9, y + 21], "rose", { d: 1.1, r: 0.68, fond: 0.45, e: 1.3 });
  P.semer((px, py) => CARTE().zone(px, py) === 2, boite(P_NIG), {
    d: 1,
    r: (px, py) => (CARTE().bord(px, py) < 1.1 ? 0.75 : 0.62),
    c: "rose",
    proba: (px, py) => 0.45 + 0.55 * Math.exp(-CARTE().bord(px, py) / 1.5),
    t: (px, py) => (0.2 * Math.hypot(px - NX, py - NY)) / 16,
  });
  P.texte(x, y + 34, "Nigeria", { police: "sans", gras: true, taille: 15, c: "rose" });
  P.texte(GENS[3][0], y - 42, "1 sur 7", { police: "sans", gras: true, taille: 15, c: "encre" });
};

// Les sept personnes s'allument tour à tour ; le Nigeria avec la sienne.
export const vie: Vie = vies.tour(GENS, { filtre: (p) => p.e >= 1, v: 1.6, ampl: 1.45 });
