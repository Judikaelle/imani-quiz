/* ef3bc938-fe4d-44df-853a-2bc5853c5312 — Quel pays possède le plus grand nombre de voisins terrestres au monde, à égalité avec la Russie (14 chacun) ? → La Chine. La silhouette de la Chine, puis ses quatorze voisins qui s'allument un à un tout autour, de la Corée du Nord au Vietnam en passant par la Russie, le Kazakhstan et l'Inde : le quatorzième au carillon. */
import { aLaDemande, dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chinevoisins";

// Projection simple : x suit la longitude × cos(36°), y suit −latitude.
const S = 4.2, COS = Math.cos((36 * Math.PI) / 180);
const pt = ([lon, lat]: readonly [number, number]): [number, number] => [180 + (lon - 104) * COS * S, 120 - (lat - 36) * S];

// Le contour, de mémoire (longitude, latitude), en partant du nord et dans le sens des aiguilles d'une montre.
const CONTOUR: [number, number][] = [
  [122.0, 53.3], [123.5, 53.5], [126.0, 52.8], [127.5, 50.2], [130.6, 48.9], [132.5, 47.7], [134.7, 48.3], [134.2, 47.0], [133.5, 45.6], [132.4, 45.2],
  [131.2, 44.9], [131.0, 43.5], [130.6, 42.6], [129.6, 42.4], [128.1, 41.9], [126.5, 41.5], [126.0, 40.9], [124.3, 39.9],
  [123.2, 39.6], [121.2, 38.8], [122.2, 40.5], [122.0, 40.9], [121.0, 40.8], [119.6, 39.9], [118.5, 39.1], [117.7, 38.9], [118.8, 37.6], [119.5, 37.1],
  [120.7, 37.8], [122.6, 37.4], [120.3, 36.1], [119.3, 35.0], [120.3, 34.3], [121.0, 32.5], [121.9, 31.7], [121.0, 30.5], [122.1, 29.9], [121.5, 28.5],
  [120.5, 27.0], [119.6, 26.0], [118.5, 24.5], [117.0, 23.5], [115.5, 22.8], [114.2, 22.3], [112.0, 21.7], [110.5, 21.0], [110.2, 20.3], [109.7, 21.0],
  [109.2, 21.5], [108.0, 21.5], [106.7, 22.0], [106.7, 22.9], [105.4, 23.3], [103.9, 22.6], [102.1, 22.4], [101.2, 21.15], [100.2, 21.5], [99.2, 22.1],
  [99.2, 23.1], [98.7, 23.9], [97.6, 23.9], [97.5, 24.8], [98.3, 25.6], [98.7, 27.5], [97.4, 28.3], [96.0, 29.4], [94.6, 29.3], [93.0, 28.4],
  [91.6, 27.9], [89.2, 28.0], [88.1, 27.9], [86.9, 28.0], [85.0, 28.6], [83.0, 29.3], [81.2, 30.3], [79.0, 31.3], [78.7, 32.5], [79.0, 34.3],
  [77.8, 35.5], [75.9, 36.6], [74.9, 37.1], [74.8, 38.0], [73.8, 38.9], [73.5, 39.45], [75.5, 40.4], [76.5, 40.4], [78.0, 41.0], [80.2, 42.2],
  [80.5, 44.0], [80.8, 45.0], [82.5, 45.2], [83.0, 47.2], [85.5, 47.0], [86.0, 48.5], [87.3, 49.1], [88.8, 48.1], [90.0, 47.9], [91.0, 46.2],
  [90.8, 45.3], [93.5, 44.9], [95.4, 44.3], [96.4, 42.7], [100.8, 42.6], [105.0, 41.6], [107.3, 42.4], [110.4, 42.8], [111.8, 43.7], [113.6, 44.7],
  [116.5, 45.3], [117.6, 46.6], [119.7, 46.7], [119.9, 47.6], [118.5, 47.9], [116.7, 49.85], [117.8, 49.5], [119.3, 50.3], [120.3, 52.0],
].map(([lon, lat]) => [lon, lat]);
const PAYS = CONTOUR.map(pt);
const HAINAN = pt([109.8, 19.2]);

// Un masque raster, calculé une fois au chargement : la zone de chaque demi-pixel (remplissage par lignes),
// et sa distance au bord le plus proche (transformée de chanfrein). Le semis ne lit plus que deux tableaux.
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
// La Chine et Hainan (un disque de 4,5 px, en polygone de 24 côtés) : 1 et 2 ; ailleurs 0.
const CARTE = aLaDemande(() => raster([PAYS, Array.from({ length: 24 }, (_, k): [number, number] => [HAINAN[0] + 4.5 * Math.cos((k * Math.PI) / 12), HAINAN[1] + 4.5 * Math.sin((k * Math.PI) / 12)])]));

// Les quatorze voisins, dans l'ordre du tour, chacun à un point de sa frontière (longitude, latitude).
const VOISINS: [number, number][] = [
  [127.5, 41.6], // Corée du Nord
  [128.5, 49.6], // Russie
  [104.0, 41.9], // Mongolie
  [82.0, 45.8], // Kazakhstan
  [77.0, 40.8], // Kirghizistan
  [74.7, 38.5], // Tadjikistan
  [74.9, 37.15], // Afghanistan
  [76.2, 36.4], // Pakistan
  [79.0, 33.0], // Inde
  [84.0, 29.0], // Népal
  [90.4, 28.0], // Bhoutan
  [98.4, 26.0], // Myanmar
  [101.6, 21.7], // Laos
  [105.2, 23.2], // Vietnam
];
const CX = 180, CY = 120, RX = 156, RY = 100;
// Chacun posé sur une couronne, dans la direction de son contact, en écartant les voisins trop serrés.
const PLACES: [number, number][] = (() => {
  const a = VOISINS.map((v) => { const [x, y] = pt(v); return Math.atan2((y - CY) / RY, (x - CX) / RX); });
  // Le tour part de la Corée du Nord et tourne dans le sens inverse des aiguilles d'une montre (à l'écran).
  const u = a.map((x) => { let d = a[0] - x; while (d < 0) d += 2 * Math.PI; return d; });
  const ECART = 0.27;
  for (let pass = 0; pass < 60; pass++)
    for (let k = 1; k < u.length; k++) {
      const g = u[k] - u[k - 1];
      if (g < ECART) { u[k] += (ECART - g) / 2; u[k - 1] -= (ECART - g) / 2; }
    }
  return u.map((d): [number, number] => [CX + RX * Math.cos(a[0] - d), CY + RY * Math.sin(a[0] - d)]);
})();

export const dessin: Dessin = (P) => {
  // La Chine.
  P.etape("souffle");
  const etiquette = (x: number, y: number) => x > CX - 34 && x < CX + 22 && y > CY - 4 && y < CY + 16;
  P.semer((x, y) => CARTE().zone(x, y) > 0 && !etiquette(x, y), [30, 40, 330, 205], {
    d: 1.6,
    r: 0.7,
    c: "encre",
    proba: (x, y) => 0.2 + 0.8 * Math.exp(-CARTE().bord(x, y) / 2.4),
    t: (x) => (0.3 * (x - 30)) / 300,
  });
  P.texte(CX - 6, CY + 6, "Chine", { police: "sans", gras: true, taille: 15, c: "encre" });
  // Ses quatorze voisins, un par un.
  VOISINS.forEach((v, k) => {
    const fin = k === 13;
    P.etape(fin ? "carillon" : "tic");
    const [x0, y0] = pt(v);
    const [x1, y1] = PLACES[k];
    const L = Math.hypot(x1 - x0, y1 - y0);
    for (let s = 2; s < L - 7; s += 3) P.point(x0 + ((x1 - x0) * s) / L, y0 + ((y1 - y0) * s) / L, 0.55, fin ? "rose" : "gris", (0.1 * s) / L);
    P.point(x0, y0, 1.6, fin ? "rose" : "gris");
    P.bille(x1, y1, 6, fin ? "rose" : "bleu", 0.1);
  });
  P.texte(300, 172, "14", { police: "titre", taille: 36, c: "rose" });
};

// Les voisins s'allument tour à tour autour de la Chine.
export const vie: Vie = vies.tour(PLACES, { filtre: (p) => p.e > 1 && PLACES.some(([x, y]) => dist(p.x, p.y, x, y) <= 6.5), v: 3, ampl: 1.5 });
