/* e00ada5c-a23b-41c6-9244-7be63400ca2c — Quel océan borde à la fois la côte est des Amériques et la côte ouest de l'Europe et de l'Afrique ? → L'océan Atlantique. Les Amériques à gauche, l'Europe et l'Afrique à droite, l'océan entre les deux, et au carillon la dorsale qui le coupe en son milieu, d'où les deux rives s'écartent encore. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "atlantiquedorsale";

// Projection simple : x suit la longitude × cos(10°), y suit −latitude ; 2,13 unités par degré.
const K = 2.13, COS = Math.cos((10 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [40 + (lon + 98) * K * COS, 12 + (60 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(pt);

// Les contours, de mémoire (latitude, longitude), très simplifiés : seules les côtes de l'océan comptent.
const AMERIQUES = carte([
  [66, -64], [60.4, -64.4], [58, -62.5], [55, -59.5], [52.3, -55.7], [51.4, -57.1], [50.2, -61], [50.1, -66.5], [49.2, -64.5], [48.5, -64.2],
  [47, -64.8], [46.2, -64], [45.6, -61], [44.6, -63.6], [43.5, -65.6], [44.6, -66], [45.2, -66.5], [44.4, -68.2], [43.7, -70.2], [42.6, -70.6],
  [42, -70.1], [41.6, -70.5], [41.5, -71.3], [40.6, -74], [39, -74.8], [38.8, -75.1], [37, -76], [35.25, -75.5], [34.6, -76.5], [33.9, -78],
  [32.8, -79.9], [31, -81.4], [30.3, -81.4], [28.5, -80.6], [26.7, -80], [25.2, -80.4], [25.9, -81.7], [27.9, -82.8], [29.9, -84.4], [30.4, -86.5],
  [30.3, -88], [29, -89.2], [29.6, -92], [29.5, -94.8], [27.8, -97.4], [25.9, -97.2], [22.2, -97.8], [19.2, -96.1], [18.2, -94.4], [18.6, -91.8],
  [20, -90.5], [21.3, -89.6], [21.2, -86.8], [18.5, -87.8], [17.5, -88.2], [15.8, -88.6], [15.9, -86], [15, -83.2], [12, -83.7], [10, -83],
  [9.3, -79.9], [8.3, -77], [9.5, -75.7], [11, -74.8], [12.4, -71.7], [11, -71.5], [11.7, -70.2], [10.6, -66.9], [10.6, -62], [8.6, -60.5],
  [6.8, -58.2], [5.8, -55.2], [4.9, -52.3], [2, -50], [0, -49.5], [-1.5, -48.5], [-0.8, -47], [-2.5, -44.3], [-2.9, -41], [-3.7, -38.5],
  [-5.2, -35.5], [-7.15, -34.8], [-8.05, -34.9], [-10.9, -37], [-13, -38.5], [-18, -39.5], [-20.3, -40.3], [-22.9, -42], [-23, -43.2],
  [-24, -46.3], [-25.5, -48.5], [-28.5, -48.8], [-30, -50.2], [-32, -52.1], [-34, -53.5], [-34.9, -54.9], [-34.9, -56.2], [-34.6, -58.4],
  [-35.4, -57.2], [-36.3, -56.7], [-38, -57.5], [-38.8, -62.3], [-41, -63], [-42, -64.5], [-48, -66], [-60, -66], [-60, -75.5], [-40, -73.7],
  [-30, -71.5], [-23.6, -70.4], [-18.5, -70.3], [-13.7, -76.2], [-12, -77.1], [-6, -81.1], [-4.7, -81.3], [-2.2, -80.9], [1, -79.9],
  [4, -77.4], [7, -77.8], [7.2, -80.9], [8.4, -83], [9.6, -85], [11, -85.7], [13.2, -87.7], [13.5, -89.8], [14.5, -92.2], [16.2, -95.2],
  [16.8, -99.9], [17.95, -102.2], [19.1, -104.3], [20.5, -105.5], [66, -112],
]);
const CUBA = carte([[21.9, -84.9], [23.1, -82.4], [23.2, -80.5], [22.3, -77.5], [21.1, -75.6], [20.2, -74.1], [19.9, -77.7], [21.2, -78.7], [21.6, -81.5], [22.2, -83.3]]);
const HISPANIOLA = carte([[19.9, -72.8], [19.9, -70.5], [19.2, -69.3], [18.4, -68.3], [18.2, -70.5], [18.3, -71.7], [18, -74.4], [18.6, -74.2], [19.7, -73.4]]);
const TERRE_NEUVE = carte([[51.6, -55.5], [49.5, -53.5], [47.6, -52.7], [46.6, -53.1], [47.6, -59.3], [49, -58.3], [50.5, -57.3]]);
const BAIE_D_HUDSON = carte([[65, -78], [62, -77.5], [60, -77.5], [58.4, -78], [56.5, -76.6], [55.3, -77.7], [54.2, -79.6], [52.5, -78.9], [51.3, -80.5], [52.9, -82.2], [54.6, -82.3], [55.2, -85], [55.5, -87.5], [57, -92.5], [58.8, -94.2], [62, -94], [65, -88]]);
const EUROPE = carte([
  [66, 5], [61, 5], [59.5, 5.3], [58.9, 5.6], [58, 7], [58.1, 8.2], [58.9, 9.8], [59.1, 11.2], [58.4, 11.3], [57.7, 11.9], [56.7, 12.7],
  [55.6, 12.9], [55.6, 12.5], [55, 12.3], [54.6, 11], [55.5, 10.2], [56.5, 10.3], [57.7, 10.6], [57, 8.6], [55.5, 8.1], [54, 8.8], [53.5, 8],
  [53.4, 6], [52.9, 4.7], [51.9, 4], [51.2, 2.8], [50.9, 1.6], [50, 1.4], [49.4, 0.1], [49.3, -0.8], [49.7, -1.3], [49.6, -1.9],
  [48.6, -1.5], [48.8, -3], [48.4, -4.8], [47.8, -4.4], [47.3, -2.5], [46.2, -1.2], [44.6, -1.2], [43.5, -1.5], [43.4, -3.8], [43.55, -5.7],
  [43.8, -7.7], [43, -9.3], [42.2, -8.9], [41.1, -8.7], [40.2, -8.9], [38.7, -9.5], [38.4, -8.8], [37, -8.95], [37, -7.9], [36.5, -6.3],
  [36, -5.6], [36.7, -4.4], [36.72, -2.19], [37.6, -0.7], [38.7, 0.2], [39.5, -0.3], [40.7, 0.9], [41.4, 2.2], [42.3, 3.2], [43.3, 5.4],
  [43.7, 7.3], [44.4, 8.9], [43.6, 10.3], [42.4, 11.2], [41.2, 13], [40.6, 14.3], [40, 15.6], [38.9, 16.2], [37.9, 16.1], [38.9, 17.1],
  [40.5, 17.2], [39.8, 18.4], [40.6, 18], [41.9, 16], [43.6, 13.5], [44.4, 12.3], [45.4, 12.3], [45.6, 13.8], [44.8, 13.9], [44, 15.3],
  [42.6, 18.1], [41.8, 19.4], [40.4, 19.5], [39.3, 20.4], [38.3, 21.4], [36.4, 22.5], [37.6, 24], [40, 23], [40.9, 24.4], [41, 29], [66, 80],
]);
const BALTIQUE = carte([[55.6, 12.9], [54.4, 10.2], [54.1, 12.1], [54, 14.2], [54.2, 16.2], [54.8, 18.4], [54.4, 18.7], [54.9, 20], [55.7, 21.1], [57.4, 21.5], [57.75, 22.6], [58.5, 23.5], [61, 21], [61, 17.2], [59.3, 18.6], [58.5, 16.8], [57.3, 16.5], [56.2, 15.6], [55.4, 14.2]]);
const GRANDE_BRETAGNE = carte([
  [58.6, -5], [58.6, -3], [57.7, -1.8], [56, -2.5], [55, -1.4], [53.7, 0.1], [52.9, 1.7], [51.4, 1.4], [50.8, 0.3], [50.6, -2], [50.2, -5],
  [50.05, -5.7], [51.2, -4.2], [51.6, -5.1], [52.8, -4.6], [53.4, -3], [54.6, -3.6], [54.8, -5], [55.5, -5.5], [56.5, -6.2], [57.5, -5.8],
]);
const IRLANDE = carte([[55.4, -7.4], [54.3, -10], [53.3, -9.9], [52.1, -10.4], [51.4, -9.8], [51.8, -8.2], [52.2, -6.4], [53.3, -6.1], [54, -6.2], [54.6, -5.6], [55.2, -6.2]]);
const AFRIQUE = carte([
  [35.8, -5.8], [35, -6.3], [34, -6.8], [33.6, -7.6], [32.3, -9.3], [31.5, -9.8], [30.4, -9.6], [27.9, -12.9], [26.1, -14.5], [23.7, -15.95],
  [20.8, -17.05], [19.4, -16.4], [18, -16.05], [16, -16.5], [14.7, -17.5], [13.5, -16.7], [12, -16.7], [11, -15], [9.5, -13.7], [8.5, -13.2],
  [6.3, -10.8], [4.4, -7.6], [5.3, -4], [4.8, -2], [5.6, 0], [6.2, 1.2], [6.4, 3.4], [4.3, 6], [4.5, 7.5], [4, 9.7], [2, 9.8], [0.4, 9.4],
  [-0.7, 8.7], [-4.8, 11.8], [-6, 12.3], [-8.8, 13.2], [-12, 13.7], [-15.2, 12.1], [-17.3, 11.7], [-22.9, 14.5], [-26.6, 15.15],
  [-28.6, 16.5], [-32, 18.3], [-33.9, 18.4], [-34.4, 18.5], [-34.8, 20], [-34, 25.6], [-33, 28], [-29.9, 31], [-25.9, 32.9], [-20, 35], [-15, 40.7], [-10.5, 40.5], [-6.8, 39.3], [-4, 39.7], [2, 45.3], [-40, 80], [66, 80], [40.2, 26.4], [38.5, 26.6], [36.8, 28], [36.2, 30], [36.5, 32], [36.8, 36], [33, 35.1], [31.5, 32],
  [31.6, 25], [32.75, 22.6], [32.1, 20.1], [30.3, 19], [31.2, 17], [32.4, 15.1], [32.9, 13.2], [33.2, 11.5], [33.8, 10.9], [34.7, 10.8],
  [35.8, 10.6], [37.08, 11.04], [37.27, 9.87], [36.9, 7.76], [36.8, 5], [36.8, 3], [35.7, -0.6], [35.1, -2.2], [35.25, -3.93], [35.9, -5.3],
]);

// La dorsale médio-atlantique, à peu près à mi-chemin des deux rives, avec son grand coude près de l'équateur.
const DORSALE = carte([[62, -29], [55, -35], [52.5, -31], [45, -28.5], [38.5, -29], [30, -42], [22, -45], [15, -46], [10, -40], [5, -33], [0, -20], [-5, -12], [-10, -13.5], [-20, -13], [-30, -14], [-37, -13], [-48, -16]]);
/** L'abscisse de la dorsale à la hauteur y. */
const dorsale = (y: number) => {
  for (let k = 1; k < DORSALE.length; k++) {
    const [xa, ya] = DORSALE[k - 1], [xb, yb] = DORSALE[k];
    if (y <= yb) return xa + ((xb - xa) * (y - ya)) / (yb - ya || 1);
  }
  return DORSALE[DORSALE.length - 1][0];
};

// Un masque raster, calculé une fois au chargement : la zone de chaque demi-pixel (remplissage par lignes),
// et sa distance au bord le plus proche (transformée de chanfrein). Le semis ne lit plus que deux tableaux.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: (readonly [readonly (readonly [number, number])[], number])[]) {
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
  // L'océan : l'eau d'un seul tenant avec le milieu de l'Atlantique Nord (le Pacifique n'y touche pas dans le cadre).
  const ocean = new Uint8Array(W * H);
  const [sx, sy] = pt([30, -40]);
  const pile = [Math.floor(sy * RES) * W + Math.floor(sx * RES)];
  while (pile.length) {
    const c = pile.pop()!;
    if (ocean[c] || zone[c]) continue;
    ocean[c] = 1;
    const i = c % W, j = (c - i) / W;
    if (i > 0) pile.push(c - 1);
    if (i < W - 1) pile.push(c + 1);
    if (j > 0) pile.push(c - W);
    if (j < H - 1) pile.push(c + W);
  }
  return { zone: (x: number, y: number) => zone[cellule(x, y)], bord: (x: number, y: number) => bord[cellule(x, y)] / RES, ocean: (x: number, y: number) => ocean[cellule(x, y)] === 1 };
}
// 1 les Amériques, 2 l'Europe et l'Afrique, 0 l'eau (la baie d'Hudson et la Baltique, creusées après coup).
const CARTE = aLaDemande(() => raster([
  [AMERIQUES, 1], [CUBA, 1], [HISPANIOLA, 1], [TERRE_NEUVE, 1], [BAIE_D_HUDSON, 0],
  [EUROPE, 2], [AFRIQUE, 2], [GRANDE_BRETAGNE, 2], [IRLANDE, 2], [BALTIQUE, 0],
]));
// La Méditerranée n'est pas dessinée comme l'océan : on la reconnaît à ce qu'elle est à l'est de Gibraltar.
const [GIB] = pt([36, -5.6]);
const [, LAT30] = pt([30, 0]), [, LAT47] = pt([47, 0]);
const mediterranee = (x: number, y: number) => x > GIB && y > LAT47 && y < LAT30;

// La carte s'efface vers ses bords : seule la région utile se dessine.
const lisse = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const fondu = (x: number, y: number) => lisse(10, 30, x) * lisse(326, 290, x) * lisse(4, 18, y) * lisse(238, 226, y);

/** Une rive : serrée le long de sa côte, clairsemée dedans, effacée vers les bords. */
function rive(P: Pinceau, z: number, c: Couleur, boite: readonly [number, number, number, number]) {
  P.semer((x, y) => CARTE().zone(x, y) === z, boite, {
    d: 1.5,
    r: (x, y) => (CARTE().bord(x, y) < 1.2 ? 0.75 : 0.6),
    c,
    proba: (x, y) => (0.14 + 0.86 * Math.exp(-CARTE().bord(x, y) / 2)) * fondu(x, y),
    t: (_x, y) => (0.35 * y) / 240,
  });
}
// L'étiquette, que l'eau laisse libre : à la latitude du cap Hatteras, entre la côte américaine et la dorsale.
const NOM: [number, number] = (() => {
  const [xc, y] = pt([35, -75.5]);
  return [(xc + dorsale(y)) / 2, y];
})();
const libre = (x: number, y: number) => !(Math.abs(x - NOM[0]) < 34 && Math.abs(y - NOM[1]) < 7);

export const dessin: Dessin = (P) => {
  // La rive ouest : les Amériques.
  P.etape("souffle");
  rive(P, 1, "encre", [2, 2, pt([0, -33])[0], 238]);
  // La rive est : l'Europe et l'Afrique.
  P.etape("souffle");
  rive(P, 2, "encre", [pt([0, -19])[0], 2, 328, 238]);
  // L'océan entre les deux.
  P.etape("souffle");
  P.semer((x, y) => CARTE().ocean(x, y) && !mediterranee(x, y) && libre(x, y), [2, 2, 358, 238], {
    d: 3.6,
    r: 0.7,
    c: "bleu",
    proba: (x, y) => (0.2 + 0.8 * Math.exp(-CARTE().bord(x, y) / 6)) * fondu(x, y),
    t: (x, y) => (0.4 * Math.abs(x - dorsale(y))) / 120,
  });
  // La dorsale, d'où le fond s'écarte : l'Atlantique s'élargit encore.
  P.etape("carillon");
  const [, yh] = pt([58, 0]), [, yb] = pt([-44, 0]);
  for (let y = yh; y <= yb; y += 2.2) P.point(dorsale(y), y, 1.05, "rose", (0.35 * (y - yh)) / (yb - yh));
  for (const lat of [40, 8, -20]) {
    const [, y] = pt([lat, 0]), x = dorsale(y);
    for (const s of [-1, 1])
      for (let k = 0; k < 5; k++) {
        const u = 6 + k * 2.2;
        P.point(x + s * u, y, 0.85, "rose", 0.3);
        if (k === 4) for (const v of [-1, 1]) for (const w of [1, 2]) P.point(x + s * (u - w * 1.6), y + v * w * 1.6, 0.85, "rose", 0.3);
      }
  }
  P.texte(NOM[0], NOM[1], "Atlantique", { police: "sans", gras: true, taille: 13, c: "rose" });
};

// Les deux rives s'écartent lentement de la dorsale, puis reviennent : l'océan respire en s'élargissant.
export const vie: Vie = (p, _i, t) => {
  const s = 1.8 * (0.5 - 0.5 * Math.cos(t * 0.9));
  if (p.e === 1) return [-s, 0, 1, 1];
  if (p.e === 2) return [s, 0, 1, 1];
  if (p.e === 3) {
    const x = dorsale(p.y), cote = p.x < x ? -1 : 1;
    return [cote * s * Math.min(1, Math.abs(p.x - x) / 60), 0, 1, 1];
  }
  return [0, 0, 1, 1];
};
