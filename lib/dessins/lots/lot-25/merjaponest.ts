/* a12f5391-2a8d-474b-9752-74ecd47211d5 — Quelle mer sépare la péninsule coréenne de l'archipel japonais ? → La mer du Japon. La carte : la péninsule coréenne, puis l'archipel japonais, et au carillon la mer entre les deux qui s'emplit d'eau, avec ses deux noms, « mer du Japon » et « mer de l'Est ». */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "merjaponest";

type LatLon = [number, number][];
// Projection simple : x suit la longitude × cos(39°), y suit −latitude.
const LAT0 = 38.75, LON0 = 133.5, S = 14, COS = Math.cos((39 * Math.PI) / 180);
const pt = ([la, lo]: readonly [number, number]): [number, number] => [180 + (lo - LON0) * COS * S, 120 - (la - LAT0) * S];

// Les contours, de mémoire, en (latitude, longitude) : la forme se reconnaît, elle n'est pas exacte.
// La frontière de la Corée du Nord, de l'embouchure du Yalou à celle du Tumen.
const FRONTIERE: LatLon = [[39.85, 124.35], [40.5, 125.0], [41.0, 126.0], [41.6, 126.9], [42.0, 128.05], [42.4, 128.9], [42.9, 129.8], [42.3, 130.7]];
// La côte coréenne, du Tumen au Yalou, par le détroit de Corée.
const COTE_COREE: LatLon = [
  [42.3, 130.7], [41.8, 129.8], [40.9, 129.7], [40.4, 128.8], [40.0, 128.2], [39.8, 127.6], [39.15, 127.45], [38.6, 128.35], [38.2, 128.6], [37.5, 129.1],
  [36.8, 129.45], [36.0, 129.55], [35.5, 129.4], [35.1, 129.05], [34.8, 128.7], [34.9, 128.2], [34.75, 127.75], [34.5, 127.4], [34.3, 126.5], [34.8, 126.4],
  [35.4, 126.4], [35.97, 126.7], [36.75, 126.15], [37.45, 126.6], [38.0, 125.7], [37.9, 124.7], [38.7, 125.3], [39.0, 125.2], [39.6, 124.8], [39.85, 124.35],
];
const COREE: LatLon = [...COTE_COREE, ...FRONTIERE.slice(1, -1)];
const JEJU: LatLon = [[33.55, 126.5], [33.45, 126.95], [33.2, 126.6], [33.3, 126.15]];
// Le continent autour : la Chine à l'ouest, la Russie au nord ; refermé hors du cadre.
const CONTINENT: LatLon = [
  [29.0, 110.0], [29.0, 121.9], [30.9, 121.9], [31.7, 121.9], [32.5, 120.9], [33.5, 120.5], [34.5, 119.5], [35.1, 119.4], [36.1, 120.4], [36.9, 121.5],
  [37.4, 122.6], [37.6, 121.4], [37.4, 120.3], [37.2, 119.0], [37.8, 118.9], [38.6, 117.6], [39.1, 117.7], [39.6, 119.2], [39.95, 119.6], [40.6, 120.8],
  [41.0, 121.4], [40.7, 122.2], [39.9, 121.9], [39.0, 121.5], [38.75, 121.15], [39.2, 122.0], [39.6, 122.9], ...FRONTIERE, [42.6, 131.0], [43.1, 131.9],
  [42.8, 132.9], [43.3, 134.0], [44.0, 135.3], [44.8, 136.3], [45.6, 137.4], [46.5, 138.3], [47.3, 139.0], [48.2, 139.9], [49.0, 140.4], [50.0, 140.6],
  [50.0, 110.0],
];
const SAKHALINE: LatLon = [[45.9, 142.05], [46.6, 141.8], [47.5, 142.0], [48.5, 142.1], [50.0, 142.1], [50.0, 143.4], [48.9, 144.5], [47.5, 143.0], [46.6, 143.4], [46.1, 143.4], [46.6, 142.75]];
const KYUSHU: LatLon = [
  [33.95, 130.9], [33.6, 130.4], [33.4, 129.6], [32.8, 129.7], [32.6, 130.1], [31.9, 130.2], [31.2, 130.2], [31.0, 130.7], [31.0, 131.0], [31.4, 131.4],
  [32.4, 131.7], [33.2, 131.9], [33.6, 131.7],
];
const SHIKOKU: LatLon = [[34.4, 133.0], [34.3, 134.6], [33.9, 134.75], [33.2, 134.2], [33.5, 133.5], [32.75, 132.98], [33.2, 132.4], [33.5, 132.0], [33.95, 132.75]];
const HONSHU: LatLon = [
  [33.95, 130.95], [34.4, 131.4], [35.0, 132.3], [35.5, 133.1], [35.55, 134.2], [35.7, 135.2], [35.5, 135.8], [36.0, 136.1], [36.6, 136.6], [37.5, 137.3],
  [37.0, 137.0], [36.8, 137.2], [37.2, 138.2], [37.9, 139.05], [38.6, 139.5], [39.7, 140.05], [40.6, 139.9], [41.25, 140.35], [40.9, 140.8], [41.3, 141.4],
  [40.5, 141.6], [39.6, 142.05], [38.3, 141.0], [37.0, 140.95], [35.7, 140.85], [35.0, 139.9], [35.25, 139.15], [34.6, 138.85], [34.6, 138.2], [34.65, 137.0],
  [34.3, 136.9], [33.45, 135.75], [34.0, 135.0], [34.65, 135.4], [34.7, 135.0], [34.4, 133.5], [34.35, 132.45], [33.95, 131.2],
];
const HOKKAIDO: LatLon = [
  [41.45, 140.1], [41.75, 140.7], [41.95, 143.25], [42.95, 144.4], [43.35, 145.8], [44.35, 145.35], [44.0, 144.3], [45.0, 142.6], [45.5, 141.95], [44.4, 141.65],
  [43.2, 140.5], [42.5, 139.85],
];
// La mer du Japon : ce qui n'est pas terre dans ce polygone, tracé par l'intérieur des terres et à travers les détroits.
const MER: LatLon = [
  [35.3, 128.7], [35.0, 128.9], [33.7, 130.2], [34.3, 131.5], [35.0, 133.5], [35.4, 135.0], [36.0, 137.0], [37.0, 138.8], [38.5, 140.2], [40.0, 140.6],
  [41.1, 140.6], [41.6, 140.4], [42.5, 141.0], [43.5, 142.0], [44.8, 142.3], [45.6, 142.0], [46.2, 142.1], [47.0, 142.4], [48.5, 142.5], [50.0, 142.5],
  [50.0, 139.0], [47.0, 137.5], [45.0, 135.0], [43.6, 132.5], [42.6, 130.0], [41.0, 128.5], [39.5, 127.0], [37.5, 128.5], [36.0, 128.8],
];
// Les zones : 1 la Corée, 2 le Japon, 3 le continent.
const CARTE_PX = [[COREE, JEJU], [KYUSHU, SHIKOKU, HONSHU, HOKKAIDO], [CONTINENT, SAKHALINE]].map((z) => z.map((poly) => poly.map(pt)));
const MER_PX = MER.map(pt);


// Un masque raster, calculé une fois au chargement : la zone de chaque demi-pixel (remplissage par lignes),
// et sa distance au bord le plus proche (transformée de chanfrein). Le semis ne lit plus que deux tableaux.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: (readonly (readonly [number, number])[])[][]) {
  const zone = new Uint8Array(W * H);
  zones.forEach((polys, z) => {
    for (const poly of polys)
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

const CARTE = aLaDemande(() => raster(CARTE_PX));
const MASQUE_MER = aLaDemande(() => raster([[MER_PX]]));
const dansLeCadre = (x: number, y: number) => x > 3 && x < 357 && y > 3 && y < 237;
/** Une terre : serrée le long de sa côte, clairsemée dedans, coupée au bord du cadre. */
function terre(P: Pinceau, z: number, c: Couleur, d: number, fond: number) {
  P.semer((x, y) => dansLeCadre(x, y) && CARTE().zone(x, y) === z, [3, 3, 357, 237], {
    d,
    r: 0.7,
    c,
    proba: (x, y) => fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 1.2),
    t: (x) => (0.3 * x) / 360,
  });
}
// Les deux étiquettes, que l'eau laisse libres.
const XE = 197, YE = 88;
const libre = (x: number, y: number) => !(x > XE - 46 && x < XE + 46 && y > YE - 12 && y < YE + 18);

export const dessin: Dessin = (P) => {
  // Le décor : la Chine et la Russie, pâles.
  terre(P, 3, "gris", 1.3, 0.02);
  // La péninsule coréenne.
  P.etape("souffle");
  terre(P, 1, "encre", 0.95, 0.05);
  // L'archipel japonais.
  P.etape("souffle");
  terre(P, 2, "encre", 0.95, 0.05);
  // La mer entre les deux, et ses deux noms.
  P.etape("carillon");
  P.semer((x, y) => dansLeCadre(x, y) && CARTE().zone(x, y) === 0 && MASQUE_MER().zone(x, y) === 1 && libre(x, y), [60, 3, 357, 237], {
    d: 3.2,
    r: 0.8,
    c: "bleu",
    proba: (x, y) => 0.3 + 0.7 * Math.exp(-CARTE().bord(x, y) / 6),
    t: (x, y) => 0.4 * Math.min(1, Math.hypot(x - XE, y - YE) / 140),
  });
  P.texte(XE, YE, "mer du Japon", { police: "sans", gras: true, taille: 13, c: "rose" });
  P.texte(XE, YE + 14, "« mer de l'Est »", { police: "sans", taille: 11, c: "gris" });
};

// La mer ondule : une houle passe d'ouest en est sur l'eau.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "bleu") return [0, 0, 1, 1];
  return [0, 0.9 * Math.sin(t * 1.6 - p.x * 0.05), 1 + 0.25 * Math.sin(t * 1.6 - p.x * 0.05), 1];
};
