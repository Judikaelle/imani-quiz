/* 88e380ad-bee6-44fb-9200-ef034218e736 — Quelle guerre civile américaine (1861-1865) a opposé les États du Nord à ceux du Sud, notamment sur la question de l'esclavage ? → La guerre de Sécession. La carte des États-Unis : le Nord en bleu, les États du Sud sécessionnistes en gris, et la ligne qui les sépare ; une fois posé, le Sud se détache et revient. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "usasecession";

// Projection simple : x suit la longitude × cos 37°, y suit −latitude ; 6,9 unités par degré de latitude. Alaska et Hawaï omis.
const S = 6.9, COS = Math.cos((37 * Math.PI) / 180);
type Pts = [number, number][];
const pr = (lon: number, lat: number): [number, number] => [180 + (lon + 95.9) * S * COS, 124 - (lat - 37) * S];
const proj = (pts: Pts): Pts => pts.map(([lon, lat]) => pr(lon, lat));

// Le contour des États-Unis, de mémoire (longitude, latitude) : la frontière du Canada, du Pacifique à l'Atlantique…
const CANADA: Pts = [
  [-124.7, 48.5], [-123.3, 48.3], [-123.2, 48.7], [-123.05, 49.0], [-95.15, 49.0], [-94.6, 48.7], [-93.0, 48.6], [-91.5, 48.1],
  [-89.6, 48.0], [-88.4, 48.3], [-85.5, 47.3], [-84.8, 46.7], [-84.4, 46.5], [-83.6, 46.1], [-82.5, 45.3], [-82.4, 43.0],
  [-82.5, 42.6], [-83.1, 42.1], [-82.7, 41.7], [-81.2, 42.3], [-79.8, 42.5], [-79.05, 42.9], [-79.05, 43.25], [-78.0, 43.6],
  [-76.5, 43.6], [-76.2, 44.2], [-75.3, 44.85], [-74.7, 45.0], [-71.5, 45.0], [-71.1, 45.3], [-70.6, 45.6], [-70.25, 46.2],
  [-70.0, 46.7], [-69.2, 47.45], [-68.3, 47.35], [-67.8, 47.07], [-67.8, 45.7], [-67.4, 45.55],
];
// … la côte atlantique jusqu'à la baie de Chesapeake…
const ATLANTIQUE_NORD: Pts = [
  [-67.0, 44.9], [-68.8, 44.2], [-70.2, 43.6], [-70.6, 42.6], [-71.0, 42.3], [-70.0, 41.7], [-71.5, 41.4], [-73.8, 40.9],
  [-74.0, 40.6], [-74.0, 39.8], [-74.9, 38.9], [-75.1, 38.3],
];
// … celle du Sud, de l'entrée de la baie au golfe du Mexique…
const COTE_SUD: Pts = [
  [-76.0, 37.0], [-75.5, 35.2], [-76.5, 34.6], [-78.0, 33.9], [-79.9, 32.8], [-81.0, 32.0], [-81.4, 30.4], [-80.6, 28.4],
  [-80.1, 26.7], [-80.4, 25.2], [-81.1, 25.1], [-81.8, 26.1], [-82.7, 27.9], [-83.0, 29.1], [-84.3, 30.0], [-85.7, 30.1],
  [-87.3, 30.3], [-88.1, 30.4], [-89.2, 29.1], [-90.5, 29.1], [-92.3, 29.6], [-94.8, 29.3], [-97.3, 27.7], [-97.2, 25.95],
];
// … le Rio Grande jusqu'à El Paso…
const RIO_GRANDE: Pts = [[-99.5, 27.5], [-101.4, 29.8], [-103.2, 29.0], [-104.7, 30.6], [-106.5, 31.8]];
// … puis la frontière du Mexique et la côte pacifique.
const OUEST: Pts = [
  [-108.2, 31.8], [-108.2, 31.3], [-111.1, 31.3], [-114.8, 32.5], [-117.1, 32.5], [-118.4, 33.9], [-120.5, 34.5], [-121.9, 36.6],
  [-122.5, 37.8], [-123.7, 38.9], [-124.4, 40.4], [-124.1, 42.0], [-124.5, 43.0], [-124.0, 46.2], [-124.7, 48.4],
];
// La limite des onze États sécessionnistes, d'El Paso à la baie de Chesapeake : le Texas, l'Arkansas, le Tennessee, puis la Virginie jusqu'au Potomac.
const LIMITE: Pts = [
  [-106.5, 31.8], [-106.62, 32.0], [-103.06, 32.0], [-103.0, 36.5], [-100.0, 36.5], [-100.0, 34.56], [-99.2, 34.4], [-98.0, 34.1],
  [-96.9, 33.9], [-95.5, 33.9], [-94.48, 33.64], [-94.43, 35.4], [-94.62, 36.5], [-90.15, 36.5], [-90.37, 36.0], [-89.7, 36.0],
  [-89.5, 36.5], [-83.67, 36.6], [-82.3, 37.0], [-81.95, 37.5], [-81.4, 37.3], [-80.3, 37.5], [-80.0, 38.0], [-79.5, 38.5],
  [-78.9, 38.8], [-78.35, 39.2], [-77.73, 39.32], [-77.25, 39.0], [-77.05, 38.85], [-77.04, 38.79], [-77.3, 38.5], [-76.9, 38.2],
  [-76.3, 38.0],
];
// Les cinq Grands Lacs : on ne les sème pas.
const LACS: Pts[] = [
  [[-92.1, 46.7], [-89.6, 48.0], [-88.2, 48.9], [-86.4, 48.75], [-84.9, 47.95], [-84.7, 46.6], [-86.6, 46.45], [-88.4, 47.3], [-90.5, 46.6]],
  [[-87.8, 41.65], [-86.9, 41.75], [-86.2, 42.8], [-86.4, 43.9], [-85.6, 45.2], [-85.0, 45.8], [-86.6, 45.9], [-87.6, 44.8], [-87.9, 43.0]],
  [[-84.6, 45.9], [-81.5, 46.1], [-80.3, 45.6], [-80.0, 44.6], [-81.2, 44.6], [-81.7, 43.3], [-82.4, 43.0], [-82.6, 43.8], [-83.4, 44.0], [-83.3, 45.0]],
  [[-83.4, 41.75], [-81.7, 41.5], [-79.8, 42.2], [-78.9, 42.85], [-80.4, 42.6], [-82.5, 42.0]],
  [[-79.8, 43.3], [-79.2, 43.8], [-77.0, 44.0], [-76.3, 44.2], [-76.2, 43.5], [-77.6, 43.3], [-79.2, 43.15]],
].map((l) => proj(l as Pts));
const ETATS_UNIS = proj([...CANADA, ...ATLANTIQUE_NORD, ...COTE_SUD, ...RIO_GRANDE, ...OUEST]);
const SUD = proj([...COTE_SUD, ...RIO_GRANDE, ...LIMITE.slice(1)]);
const LIGNE = proj(LIMITE);

// Un masque de la toile au demi-pixel, rempli une fois par lignes de balayage (une zone écrase les précédentes),
// et la distance de chaque case au bord de sa zone (chanfrein) : le semis ne lit plus que deux tableaux.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: Pts[][]) {
  const zone = new Uint8Array(W * H);
  zones.forEach((polys, z) => {
    for (const poly of polys)
      for (let j = 0; j < H; j++) {
        const y = (j + 0.5) / RES;
        const xs: number[] = [];
        for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
          const [xi, yi] = poly[i], [xk, yk] = poly[k];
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
// 1 le Nord, 2 le Sud, 3 les lacs.
const CARTE = aLaDemande(() => raster([[ETATS_UNIS], [SUD], LACS]));

const ETIQ_NORD = pr(-100, 44), ETIQ_SUD = pr(-87.5, 33.2);
const libre = (x: number, y: number) => !(Math.abs(x - ETIQ_NORD[0]) < 22 && Math.abs(y - ETIQ_NORD[1]) < 10) && !(Math.abs(x - ETIQ_SUD[0]) < 18 && Math.abs(y - ETIQ_SUD[1]) < 10);

export const dessin: Dessin = (P) => {
  // Le Nord : l'Union.
  P.etape("souffle");
  P.semer((x, y) => CARTE().zone(x, y) === 1 && libre(x, y), [15, 25, 345, 215], {
    d: 1.6,
    r: 0.7,
    c: "bleu",
    proba: (x, y) => 0.16 + 0.84 * Math.exp(-CARTE().bord(x, y) / 2.2),
    t: (x) => (0.3 * (360 - x)) / 360,
  });
  P.texte(ETIQ_NORD[0], ETIQ_NORD[1], "Nord", { police: "sans", gras: true, taille: 16, c: "bleu" });
  // Le Sud : les États qui font sécession.
  P.etape("tonnerre");
  P.semer((x, y) => CARTE().zone(x, y) === 2 && libre(x, y), [110, 90, 345, 225], {
    d: 1.6,
    r: 0.8,
    c: "gris",
    proba: (x, y) => 0.26 + 0.74 * Math.exp(-CARTE().bord(x, y) / 2.2),
    t: (x) => (0.3 * (360 - x)) / 360,
  });
  P.texte(ETIQ_SUD[0], ETIQ_SUD[1], "Sud", { police: "sans", gras: true, taille: 16, c: "encre" });
  // La ligne de la sécession, de la Virginie au Texas.
  P.etape("carillon");
  P.trace(LIGNE.slice().reverse(), { pas: 1.4, r: 1, c: "rose", t0: 0, t1: 0.45 });
};

// Le Sud se détache de l'Union, puis revient s'y coller.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 2) return [0, 0, 1, 1];
  const u = Math.max(0, Math.sin(t * 0.9)) ** 2;
  return [2.6 * u, 3.6 * u, 1, 1];
};
