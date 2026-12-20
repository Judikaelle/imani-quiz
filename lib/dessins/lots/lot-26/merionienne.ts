/* 1b0477cb-b33c-4777-84fd-720c1e33586d — Quelle mer de la Méditerranée, bordée par l'Italie, la Grèce et l'Albanie, s'ouvre au nord sur l'Adriatique par le canal d'Otrante ? → La mer Ionienne. L'Italie du Sud, l'Albanie et la Grèce en pâle ; la mer entre elles se remplit, s'ouvre au nord par le canal d'Otrante vers l'Adriatique, et au carillon sa fosse s'assombrit : plus de 5 000 m. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "merionienne";

// Projection simple : x suit la longitude × cos(38,8°), y suit −latitude ; 38 unités par degré de latitude.
const K = 38, COS = Math.cos((38.8 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon - 18.4) * COS * K, 120 - (lat - 38.8) * K];

// Les côtes, de mémoire, en (latitude, longitude), refermées hors du cadre.
const ITALIE: [number, number][] = [
  [42.3, 12.0], [41.73, 12.28], [41.45, 12.62], [41.23, 13.05], [41.28, 13.25], [41.21, 13.57], [41.02, 13.93], [40.82, 14.12], [40.84, 14.25], [40.57, 14.33],
  [40.63, 14.6], [40.68, 14.76], [40.35, 14.99], [40.25, 14.9], [40.03, 15.27], [40.07, 15.63], [39.99, 15.71], [39.81, 15.79], [39.36, 16.03], [39.13, 16.07],
  [38.9, 16.2], [38.73, 16.16], [38.68, 15.9], [38.62, 15.83], [38.43, 15.9], [38.36, 15.85], [38.25, 15.72], [38.22, 15.64], [38.1, 15.64], [37.95, 15.68],
  [37.92, 16.06], [38.24, 16.26], [38.32, 16.4], [38.68, 16.55], [38.82, 16.62], [38.9, 17.1], [39.08, 17.13], [39.4, 17.15], [39.5, 16.95], [39.6, 16.65],
  [39.75, 16.5], [39.87, 16.53], [40.2, 16.68], [40.37, 16.83], [40.47, 17.24], [40.25, 17.9], [40.05, 17.98], [39.8, 18.36], [40.15, 18.49], [40.39, 18.3],
  [40.64, 17.94], [40.95, 17.3], [41.12, 16.87], [41.32, 16.28], [41.63, 15.92], [41.7, 16.05], [41.88, 16.18], [41.95, 16.02], [41.93, 15.88], [41.9, 15.4],
  [42.0, 14.99], [42.12, 14.7], [42.3, 14.45],
];
const SICILE: [number, number][] = [
  [38.02, 12.5], [38.18, 12.73], [38.12, 13.36], [38.04, 14.02], [38.16, 14.75], [38.25, 15.25], [38.27, 15.65], [38.19, 15.56], [37.85, 15.3], [37.5, 15.09],
  [37.22, 15.22], [37.07, 15.29], [36.69, 15.13], [36.72, 14.85], [37.06, 14.25], [37.1, 13.94], [37.27, 13.58], [37.5, 13.08], [37.65, 12.59], [37.8, 12.43],
];
const BALKANS: [number, number][] = [
  [42.3, 19.0], [42.1, 19.1], [41.93, 19.2], [41.87, 19.37], [41.81, 19.59], [41.58, 19.45], [41.31, 19.45], [41.0, 19.45], [40.8, 19.4], [40.45, 19.49],
  [40.35, 19.45], [40.43, 19.28], [40.25, 19.4], [40.17, 19.6], [40.1, 19.74], [39.87, 20.0], [39.62, 20.18], [39.5, 20.26], [39.28, 20.4], [38.95, 20.75],
  [38.8, 20.72], [38.67, 20.95], [38.53, 21.08], [38.33, 21.1], [38.37, 21.43], [38.33, 21.77], [38.39, 21.83], [38.43, 22.42], [38.38, 22.63], [38.2, 22.9],
  [37.98, 22.98], [37.94, 22.93], [38.08, 22.63], [38.25, 22.08], [38.3, 21.78], [38.25, 21.73], [38.17, 21.38], [37.94, 21.14], [37.65, 21.32], [37.25, 21.67],
  [36.91, 21.69], [36.82, 21.7], [36.72, 21.88], [36.8, 21.96], [37.02, 22.11], [36.89, 22.23], [36.67, 22.38], [36.38, 22.48], [36.6, 22.55], [36.76, 22.57],
  [36.79, 22.66], [36.52, 23.06], [36.44, 23.2], [36.69, 23.05], [37.17, 22.86], [37.4, 22.76], [37.57, 22.8], [37.32, 23.15], [37.38, 23.25], [37.6, 23.36],
  [37.63, 23.16], [37.88, 22.99], [37.92, 23.02], [37.99, 23.34], [37.95, 23.6], [37.65, 24.02], [38.2, 24.1], [38.2, 24.8], [42.3, 24.8],
];
const ILES: [number, number][][] = [
  [[39.8, 19.65], [39.78, 19.95], [39.65, 19.93], [39.6, 19.92], [39.45, 20.05], [39.37, 20.12], [39.45, 19.98], [39.6, 19.85], [39.7, 19.72]], // Corfou
  [[38.85, 20.7], [38.8, 20.75], [38.6, 20.72], [38.58, 20.6], [38.7, 20.57]], // Leucade
  [[38.5, 20.55], [38.3, 20.7], [38.12, 20.8], [38.1, 20.6], [38.2, 20.4], [38.3, 20.35]], // Céphalonie
  [[38.48, 20.65], [38.35, 20.72], [38.33, 20.68], [38.42, 20.62]], // Ithaque
  [[37.93, 20.7], [37.85, 20.95], [37.7, 20.98], [37.65, 20.85], [37.75, 20.65]], // Zante
  [[36.38, 22.95], [36.3, 23.07], [36.15, 23.0], [36.25, 22.9]], // Cythère
];
// La mer Ionienne : du canal d'Otrante (Otrante – cap Linguetta) au détroit de Messine, sans l'Adriatique, la Tyrrhénienne ni le golfe de Corinthe.
// Le polygone passe dans les terres ; seule l'eau qu'il enferme compte.
const IONIENNE: [number, number][] = [
  [40.15, 18.5], [40.43, 19.28], [40.2, 20.5], [39.0, 21.3], [38.33, 21.78], [37.5, 22.3], [36.38, 22.48], [35.0, 22.48], [35.0, 15.13], [36.69, 15.13],
  [37.5, 14.8], [38.0, 15.3], [38.24, 15.62], [38.15, 15.8], [38.6, 16.25], [39.0, 16.4], [39.5, 16.4], [40.0, 16.1], [40.5, 16.6], [40.6, 17.4], [40.35, 18.1],
];
const OTRANTE = pt([40.15, 18.49]), LINGUETTA = pt([40.43, 19.28]);
const CALYPSO = pt([36.57, 21.13]);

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

// Les terres (1 et plus) ; la mer Ionienne à part, pour ne pas tracer de faux rivage au milieu de l'eau.
const TERRE = aLaDemande(() => raster([ITALIE, SICILE, BALKANS, ...ILES].map((p) => p.map(pt))));
const MER = aLaDemande(() => raster([IONIENNE.map(pt)]));

const ETIQ_FOSSE = [140, 203, 250, 221], ETIQ_ADRIATIQUE = [130, 13, 206, 31];
const libre = (x: number, y: number) => [ETIQ_FOSSE, ETIQ_ADRIATIQUE].every(([a, b, c, d]) => x < a || x > c || y < b || y > d);
const lisse = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));

/** Les terres : un bord serré, un dedans clairsemé. */
function terres(P: Pinceau) {
  P.semer((x, y) => x > 3 && x < 357 && y > 3 && y < 237 && TERRE().zone(x, y) > 0, [3, 3, 357, 237], {
    d: 1.6,
    r: (x, y) => (TERRE().bord(x, y) < 1.3 ? 0.8 : 0.62),
    c: (x, y) => (TERRE().bord(x, y) < 1.3 ? "gris" : "pale"),
    proba: (x, y) => (TERRE().bord(x, y) < 1.3 ? 1 : 0.1 + 0.5 * Math.exp(-TERRE().bord(x, y) / 3)),
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : l'Italie, la Sicile, l'Albanie, la Grèce et les îles Ioniennes.
  terres(P);
  // La mer Ionienne se remplit, du nord au sud.
  P.etape("souffle");
  P.semer((x, y) => x > 3 && x < 357 && y > 3 && y < 237 && MER().zone(x, y) === 1 && TERRE().zone(x, y) === 0 && libre(x, y), [3, 3, 357, 237], {
    d: 2.5,
    r: 0.75,
    c: "bleu",
    proba: (x, y) => (0.22 + 0.78 * Math.exp(-TERRE().bord(x, y) / 4)) * lisse(236, 214, y),
    t: (_x, y) => (0.5 * y) / 240,
  });
  // Au nord, le canal d'Otrante ouvre sur l'Adriatique.
  P.etape("goutte");
  const [mx, my] = [(OTRANTE[0] + LINGUETTA[0]) / 2, (OTRANTE[1] + LINGUETTA[1]) / 2];
  const HAUT = my - 36;
  for (let s = -26; s <= HAUT; s += 3.2) P.point(mx - s * 0.12, my - s, 1.1, "bleu", (0.3 * (s + 26)) / (HAUT + 26));
  const [hx, hy] = [mx - HAUT * 0.12, my - HAUT];
  for (const sens of [-1, 1]) for (let s = 2; s <= 9; s += 2.4) P.point(hx + sens * s * 0.7, hy + s * 0.75, 1.1, "bleu", 0.3);
  P.texte(168, 22, "Adriatique", { police: "sans", gras: true, taille: 13, c: "gris" });
  // Au large du Péloponnèse, la fosse : plus de 5 000 m.
  P.etape("carillon");
  P.disque(CALYPSO[0], CALYPSO[1], 13, {
    d: 1.1,
    r: (x, y) => 0.95 - (0.45 * Math.hypot(x - CALYPSO[0], y - CALYPSO[1])) / 13,
    c: "indigo",
    proba: (x, y) => 1 - 0.8 * (Math.hypot(x - CALYPSO[0], y - CALYPSO[1]) / 13) ** 1.5,
    t: (x, y) => (0.3 * Math.hypot(x - CALYPSO[0], y - CALYPSO[1])) / 13,
  });
  P.texte(248, 212, "plus de 5 000 m", { police: "sans", gras: true, taille: 13, c: "indigo", aligne: "right" });
};

// La houle passe du nord au sud ; la fosse se creuse doucement ; l'eau file par le canal.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "indigo") {
    const k = 0.06 * Math.sin(t * 1.4);
    return [(CALYPSO[0] - p.x) * k, (CALYPSO[1] - p.y) * k, 1, 1];
  }
  if (p.c !== "bleu") return [0, 0, 1, 1];
  if (p.e === 2) {
    const u = p.y - (((t * 60) % 300) - 30);
    return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 400), 1];
  }
  const u = p.y - (((t * 45) % 260) - 20);
  return [0, 0, 1 + 0.7 * Math.exp(-(u * u) / 60), 1];
};
