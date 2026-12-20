/* 7d4cf129-4946-4e69-b481-502640a6d077 — Le 12 décembre 1901, entre quels deux points Guglielmo Marconi réalise-t-il la première transmission radio transatlantique ? → Terre-Neuve (Canada) et les Cornouailles (Angleterre). L'Atlantique Nord : de Poldhu, à la pointe des Cornouailles, la lettre S en morse (trois points) traverse l'océan par le plus court chemin jusqu'à Signal Hill, à Terre-Neuve. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "marconipoldhu";

// Projection simple : x suit la longitude × cos 50°, y suit −latitude ; 8,5 unités par degré de latitude.
const K = 8.5, KX = K * Math.cos((50 * Math.PI) / 180);
const pr = (lat: number, lon: number): [number, number] => [180 + (lon + 29) * KX, (59.6 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(([lat, lon]) => pr(lat, lon));

// Les contours, de mémoire, en (latitude, longitude). Terre-Neuve, du cap Bauld dans le sens des aiguilles d'une montre.
const TERRE_NEUVE = carte([
  [51.64, -55.43], [51.1, -55.8], [50.4, -56.1], [49.8, -56.5], [49.85, -55.7], [49.55, -55.0], [49.4, -54.0], [49.25, -53.5], [48.65, -53.05], [48.3, -53.6],
  [47.85, -53.75], [48.08, -52.95], [47.7, -52.75], [47.52, -52.62], [47.0, -52.85], [46.65, -53.08], [46.75, -53.6], [46.82, -54.15], [47.3, -53.95], [47.8, -54.05],
  [47.4, -54.8], [46.9, -55.5], [47.1, -55.95], [47.45, -55.5], [47.55, -56.3], [47.6, -57.5], [47.62, -59.3], [48.0, -59.2], [48.5, -58.8], [48.6, -59.3],
  [49.0, -58.3], [49.5, -57.9], [50.2, -57.6], [50.8, -57.1], [51.3, -56.7],
]);
// Le Labrador, le golfe du Saint-Laurent et la Nouvelle-Écosse, refermés à l'ouest hors du cadre.
const AMERIQUE = carte([
  [60.4, -64.4], [58, -62.5], [57, -61.5], [56, -60.5], [55, -59], [54, -57.5], [53.5, -56], [52.3, -55.7], [51.5, -56.5], [51.4, -57.2],
  [50.7, -58.5], [50.3, -60.5], [50.2, -62], [50.2, -66], [48.8, -66], [48.8, -64.2], [47.8, -64.6], [46.5, -64.6], [45.9, -62.7], [45.65, -61.9],
  [46.6, -61.05], [47.03, -60.45], [46.25, -59.85], [45.33, -61.0], [44.65, -63.57], [43.5, -65.7], [43, -70], [62, -70],
]);
const IRLANDE = carte([
  [55.38, -7.37], [55.22, -6.15], [54.65, -5.7], [54.3, -5.5], [54.0, -6.3], [53.35, -6.2], [53.0, -6.0], [52.17, -6.36], [52.1, -7.0], [51.8, -8.3],
  [51.45, -9.8], [52.1, -10.4], [52.56, -9.93], [53.2, -9.1], [53.4, -10.2], [53.95, -10.1], [54.3, -10.0], [54.5, -8.4], [55.15, -8.3],
]);
const GRANDE_BRETAGNE = carte([
  [50.07, -5.71], [49.96, -5.2], [50.35, -4.15], [50.22, -3.64], [50.52, -2.45], [50.6, -1.3], [50.73, -0.78], [50.73, 0.24], [51.13, 1.33], [51.38, 1.45],
  [51.5, 0.8], [51.95, 1.3], [52.48, 1.75], [52.93, 1.3], [52.9, 0.3], [53.6, 0.15], [54.12, -0.08], [54.5, -0.6], [54.98, -1.42], [55.77, -2.0],
  [56.0, -2.6], [56.28, -2.58], [57.15, -2.08], [57.5, -1.78], [57.7, -2.0], [57.6, -3.9], [57.87, -3.77], [58.44, -3.08], [58.64, -3.02], [58.67, -3.38],
  [58.62, -5.0], [57.9, -5.2], [57.3, -5.7], [56.73, -6.22], [55.3, -5.8], [55.9, -4.8], [54.64, -4.86], [54.9, -3.4], [54.5, -3.6], [54.05, -2.9],
  [53.4, -3.0], [53.3, -4.6], [52.8, -4.75], [52.4, -4.1], [51.88, -5.3], [51.65, -5.0], [51.6, -3.9], [51.5, -3.0], [51.35, -3.2], [51.2, -3.5],
  [51.02, -4.53], [50.55, -4.95], [50.42, -5.08], [50.21, -5.48],
]);
// La France, l'Espagne et le Portugal, puis le Maroc, refermés à l'est et au sud hors du cadre.
const CONTINENT = carte([
  [51.1, 2.5], [50.95, 1.85], [50.1, 1.5], [49.7, 0.2], [49.45, 0.1], [49.3, -0.4], [49.4, -1.2], [49.7, -1.3], [49.65, -1.85], [48.85, -1.6],
  [48.6, -2.0], [48.7, -3.0], [48.8, -3.5], [48.6, -4.6], [48.35, -4.77], [48.0, -4.7], [47.75, -4.1], [47.5, -2.8], [47.25, -2.15], [46.5, -1.8],
  [45.6, -1.2], [44.6, -1.25], [43.5, -1.5], [43.4, -3.8], [43.55, -5.8], [43.75, -7.7], [43.2, -9.3], [42.0, -8.9], [40.0, -8.9], [38.7, -9.5],
  [37.95, -8.85], [37.0, -8.95], [37.15, -7.4], [36.8, -6.4], [36.0, -5.6], [36.15, -5.35], [36.7, -4.4], [36.75, -2.2], [37.6, -0.7], [38.7, 0.2],
  [39.4, -0.3], [40.5, 0.6], [41.2, 1.5], [41.6, 2.6], [41.6, 4], [52, 4],
]);
const MAROC = carte([
  [35.8, -5.9], [35.2, -6.15], [34.0, -6.8], [33.6, -7.6], [32.3, -9.25], [31.5, -9.8], [30.4, -9.6], [29, -10.5], [29, 4], [36.8, 4],
  [36.8, 3.0], [35.7, -0.6], [35.2, -2.9], [35.9, -5.3],
]);

// Les deux stations : Poldhu, au bout des Cornouailles, et Signal Hill, à Saint-Jean de Terre-Neuve.
const POLDHU: [number, number] = [50.03, -5.26], SIGNAL_HILL: [number, number] = [47.57, -52.68];
// Le plus court chemin de l'une à l'autre : l'arc de grand cercle, par interpolation sphérique.
const rad = Math.PI / 180;
const vec = ([lat, lon]: [number, number]) => [Math.cos(lat * rad) * Math.cos(lon * rad), Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad)];
const [VA, VB] = [vec(POLDHU), vec(SIGNAL_HILL)];
const OMEGA = Math.acos(VA[0] * VB[0] + VA[1] * VB[1] + VA[2] * VB[2]);
/** Le point de l'arc à la fraction u (0 à Poldhu, 1 à Signal Hill), sur la carte. */
function arc(u: number): [number, number] {
  const a = Math.sin((1 - u) * OMEGA) / Math.sin(OMEGA), b = Math.sin(u * OMEGA) / Math.sin(OMEGA);
  const [x, y, z] = [0, 1, 2].map((k) => a * VA[k] + b * VB[k]);
  return pr(Math.atan2(z, Math.hypot(x, y)) / rad, Math.atan2(y, x) / rad);
}
const [PX, PY] = pr(...POLDHU), [SX, SY] = pr(...SIGNAL_HILL);
// Le signal : la lettre S en morse, trois points, répétée tout le long de l'arc.
const GROUPES = 11, PERIODE = 1 / GROUPES;
const S = Array.from({ length: GROUPES * 3 }, (_, k) => (Math.floor(k / 3) + 0.22 + (k % 3) * 0.17) * PERIODE);
const DT = 0.45;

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
// 1 la Grande-Bretagne et l'Irlande, 2 Terre-Neuve, 3 le reste des côtes ; 0 la mer.
const CARTE = aLaDemande(() => raster([[GRANDE_BRETAGNE, IRLANDE], [TERRE_NEUVE], [AMERIQUE, CONTINENT, MAROC]]));

// Les étiquettes, que les terres laissent libres.
const libre = (x: number, y: number) => !(x > 226 && x < 302 && y > 87 && y < 101) && !(x > 18 && x < 98 && y > 117 && y < 131);
const dansLeCadre = (x: number, y: number) => x > 1 && x < 359 && y > 1 && y < 239;

/** Une terre : sa côte, serrée, puis un semis clairsemé dedans. */
function terre(P: Pinceau, anneaux: Anneau[], z: number, c: Couleur, r: number) {
  for (const anneau of anneaux)
    for (let i = 0; i < anneau.length; i++) {
      const [ax, ay] = anneau[i];
      const [bx, by] = anneau[(i + 1) % anneau.length];
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 1.4));
      for (let k = 0; k < n; k++) {
        const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n;
        if (dansLeCadre(x, y) && libre(x, y)) P.point(x, y, r, c, (0.3 * x) / 360);
      }
    }
  P.semer((x, y) => dansLeCadre(x, y) && CARTE().zone(x, y) === z && libre(x, y), [2, 2, 358, 238], {
    d: 2.4,
    r: r * 0.85,
    c,
    proba: (x, y) => (CARTE().bord(x, y) < 1.3 ? 0 : 0.06 + 0.5 * Math.exp(-CARTE().bord(x, y) / 3)),
    t: (x) => (0.3 * x) / 360,
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : les côtes voisines, pâles.
  terre(P, [AMERIQUE, CONTINENT, MAROC], 3, "pale", 0.6);
  // Les îles britanniques.
  P.etape("souffle");
  terre(P, [GRANDE_BRETAGNE, IRLANDE], 1, "encre", 0.65);
  // Terre-Neuve.
  P.etape("souffle");
  terre(P, [TERRE_NEUVE], 2, "encre", 0.65);
  // L'émetteur de Poldhu, au bout des Cornouailles.
  P.etape("goutte");
  P.point(PX, PY, 2.6, "rose");
  for (const R of [5, 9]) P.cercle(PX, PY, R, { pas: 1.8, r: 0.6, c: "rose", t0: R / 40, t1: R / 40 });
  P.texte(300, 94, "Cornouailles", { police: "sans", gras: true, taille: 12, c: "encre", aligne: "right" });
  // La lettre S, trois points, traverse l'océan.
  P.etape("goutte");
  for (const u of S) {
    const [x, y] = arc(u);
    P.point(x, y, 1.35, "rose", DT * u);
  }
  // Signal Hill, à Terre-Neuve, l'entend.
  P.etape("carillon");
  P.point(SX, SY, 2.6, "rose");
  P.cercle(SX, SY, 5, { pas: 1.8, r: 0.6, c: "rose" });
  P.texte(58, 124, "Terre-Neuve", { police: "sans", gras: true, taille: 13, c: "rose" });
};

// Le signal file de Poldhu vers Terre-Neuve : les trois points de chaque S glissent le long de l'arc, sans fin ;
// ceux qui arrivent au bout s'effacent.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 4) return [0, 0, 1, 1];
  const u = p.dt / DT;
  const v = u + ((t * 0.035) % PERIODE);
  if (v > 1) return [0, 0, 1, 0];
  const [x0, y0] = arc(u), [x1, y1] = arc(v);
  return [x1 - x0, y1 - y0, 1, 1];
};
