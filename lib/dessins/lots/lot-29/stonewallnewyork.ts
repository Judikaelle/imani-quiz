/* c87b6f72-41d8-4cb1-9441-69a41d90d026 — Dans quelle ville les émeutes de Stonewall, point de départ du mouvement moderne des fiertés, ont-elles éclaté en juin 1969 ? → New York. La carte des États-Unis, San Francisco, Los Angeles et Chicago, villes des marches de 1970, puis New York, en rose, où tout a éclaté en 1969. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "stonewallnewyork";

/**
 * Le champ d'un polygone, calculé une fois sur une grille fine (RES cases par unité) dans sa boîte :
 * `dedans` lit un masque rempli ligne à ligne, `bord` une distance au bord propagée en deux passes
 * (chanfrein) — au lieu de parcourir le polygone à chaque essai de semis.
 */
const RES = 2;
function champ(pts: readonly (readonly [number, number])[], [x0, y0, x1, y1]: readonly [number, number, number, number]) {
  const W = Math.ceil((x1 - x0) * RES) + 1, H = Math.ceil((y1 - y0) * RES) + 1;
  const masque = new Uint8Array(W * H);
  const dist = new Float32Array(W * H).fill(1e9);
  for (let j = 0; j < H; j++) {
    const y = y0 + (j + 0.5) / RES;
    const xs: number[] = [];
    for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
      const [[ax, ay], [bx, by]] = [pts[k], pts[i]];
      if (ay > y !== by > y) xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
    }
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2)
      for (let i = Math.max(0, Math.ceil((xs[q] - x0) * RES - 0.5)); i < W && x0 + (i + 0.5) / RES < xs[q + 1]; i++) masque[j * W + i] = 1;
  }
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const m = masque[j * W + i];
      if ((i > 0 && masque[j * W + i - 1] !== m) || (i < W - 1 && masque[j * W + i + 1] !== m) || (j > 0 && masque[(j - 1) * W + i] !== m) || (j < H - 1 && masque[(j + 1) * W + i] !== m)) dist[j * W + i] = 0.5;
    }
  const D = Math.SQRT2;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      let v = dist[j * W + i];
      if (i > 0) v = Math.min(v, dist[j * W + i - 1] + 1);
      if (j > 0) {
        v = Math.min(v, dist[(j - 1) * W + i] + 1);
        if (i > 0) v = Math.min(v, dist[(j - 1) * W + i - 1] + D);
        if (i < W - 1) v = Math.min(v, dist[(j - 1) * W + i + 1] + D);
      }
      dist[j * W + i] = v;
    }
  for (let j = H - 1; j >= 0; j--)
    for (let i = W - 1; i >= 0; i--) {
      let v = dist[j * W + i];
      if (i < W - 1) v = Math.min(v, dist[j * W + i + 1] + 1);
      if (j < H - 1) {
        v = Math.min(v, dist[(j + 1) * W + i] + 1);
        if (i < W - 1) v = Math.min(v, dist[(j + 1) * W + i + 1] + D);
        if (i > 0) v = Math.min(v, dist[(j + 1) * W + i - 1] + D);
      }
      dist[j * W + i] = v;
    }
  const case_ = (x: number, y: number) => {
    const i = Math.floor((x - x0) * RES), j = Math.floor((y - y0) * RES);
    return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
  };
  return {
    dedans: (x: number, y: number) => {
      const k = case_(x, y);
      return k >= 0 && masque[k] === 1;
    },
    bord: (x: number, y: number) => {
      const k = case_(x, y);
      return k < 0 ? 1e9 : dist[k] / RES;
    },
  };
}

// Projection : x suit la longitude × cos(38°), y l'opposé de la latitude.
const K = 6.9, COS = Math.cos((38 * Math.PI) / 180);
const pr = (lon: number, lat: number): [number, number] => [22 + (lon + 124.8) * COS * K, 22 + (49.4 - lat) * K];
// Les États-Unis contigus, de mémoire : la frontière du Canada et ses Grands Lacs, la côte atlantique,
// le golfe du Mexique, la frontière du Mexique, puis la côte pacifique.
const USA = [
  [-124.7, 48.4], [-123.2, 49.0], [-95.2, 49.0], [-95.2, 49.4], [-94.6, 48.7], [-91.0, 48.2], [-89.6, 48.0],
  [-84.8, 46.5], [-82.4, 43.0], [-83.1, 42.0], [-82.5, 41.7], [-79.0, 42.9], [-79.2, 43.4], [-76.3, 44.2], [-74.7, 45.0],
  [-71.5, 45.0], [-70.0, 46.7], [-69.2, 47.45], [-67.8, 47.1], [-67.8, 45.7], [-67.0, 44.8], [-68.8, 44.3], [-70.2, 43.6],
  [-70.8, 42.6], [-71.0, 42.3], [-70.0, 41.8], [-70.6, 41.5], [-71.9, 41.3], [-74.0, 40.6], [-74.0, 40.0], [-74.9, 38.9],
  [-75.1, 38.3], [-76.0, 37.0], [-75.5, 35.2], [-76.5, 34.7], [-77.9, 33.9], [-79.2, 33.2], [-80.9, 32.0], [-81.4, 30.4],
  [-80.6, 28.4], [-80.1, 26.5], [-80.4, 25.2], [-81.1, 25.1], [-81.8, 26.1], [-82.7, 27.9], [-83.6, 29.9], [-84.3, 30.0],
  [-85.4, 29.7], [-86.5, 30.4], [-88.0, 30.4], [-89.6, 30.2], [-89.3, 29.0], [-90.5, 29.1], [-92.0, 29.6], [-93.8, 29.7],
  [-94.8, 29.3], [-97.2, 27.6], [-97.2, 25.9], [-99.1, 26.4], [-99.5, 27.5], [-101.4, 29.8], [-102.4, 29.8], [-103.1, 29.0],
  [-104.5, 29.6], [-106.5, 31.8], [-108.2, 31.8], [-108.2, 31.3], [-111.1, 31.3], [-114.8, 32.5], [-117.1, 32.5],
  [-118.5, 34.0], [-120.6, 34.5], [-121.9, 36.6], [-122.5, 37.8], [-123.7, 38.9], [-124.4, 40.4], [-124.2, 42.0],
  [-124.5, 42.8], [-124.0, 46.2],
].map(([lon, lat]) => pr(lon, lat));
// Les villes des marches de 1970, puis New York.
const VILLES: [number, number][] = [pr(-122.4, 37.8), pr(-118.2, 34.05), pr(-87.6, 41.9)];
const NY = pr(-74.0, 40.75);
const BOITE = [16, 16, 344, 218] as const;

export const dessin: Dessin = (P) => {
  const usa = champ(USA, BOITE);
  // Les États-Unis : un bord serré, un dedans clairsemé.
  P.etape("souffle");
  P.trace(USA, { ferme: true, pas: 1.6, r: 0.8, c: "gris", t0: 0, t1: 0.3 });
  P.semer((x, y) => usa.dedans(x, y), BOITE, {
    d: 2.2,
    r: 0.6,
    c: "pale",
    proba: (x, y) => 0.25 + 0.75 * Math.exp(-usa.bord(x, y) / 3),
    t: (x) => (0.35 * (x - 16)) / 328,
  });
  // San Francisco, Los Angeles, Chicago : les marches de 1970.
  VILLES.forEach(([x, y]) => {
    P.etape("goutte");
    P.bille(x, y, 4.2, "encre", 0);
  });
  // New York, où tout a commencé.
  P.etape("carillon");
  P.bille(NY[0], NY[1], 6.5, "rose", 0);
  P.cercle(NY[0], NY[1], 11, { pas: 2, r: 0.75, c: "rose", t0: 0.1, t1: 0.25 });
  P.texte(NY[0] + 16, NY[1] + 26, "New York", { police: "sans", gras: true, taille: 13.5, c: "rose" });
  P.texte(NY[0] + 16, NY[1] + 43, "1969", { police: "sans", gras: true, taille: 13.5, c: "rose" });
};

// Une onde part de New York et gagne, à son passage, les trois autres villes.
export const vie: Vie = (p, _i, t) => {
  if (p.e < 2) return [0, 0, 1, 1];
  const d = Math.hypot(p.x - NY[0], p.y - NY[1]);
  const front = ((t * 110) % 380) - 10;
  return [0, 0, 1 + 0.6 * Math.exp(-((d - front) ** 2) / 260), 1];
};
