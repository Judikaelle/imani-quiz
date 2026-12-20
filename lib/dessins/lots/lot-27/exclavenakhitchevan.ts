/* 79a26983-453b-4abf-8a11-08b6afa8434b — Quelle république autonome, exclave de l'Azerbaïdjan séparée du reste du pays par le territoire arménien, partage aussi des frontières avec l'Iran et la Turquie ? → Le Nakhitchevan. La carte du Caucase du Sud : l'Azerbaïdjan, puis l'Arménie en travers, puis, de l'autre côté, le Nakhitchevan contre l'Iran, sa courte frontière turque cerclée. */
import { aLaDemande, dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "exclavenakhitchevan";

type Pts = [number, number][];
// Projection simple : x proportionnel à la longitude × cos(40°), y à −latitude. Frontières tracées de mémoire (longitude, latitude).
const KY = 46, KX = KY * Math.cos((40 * Math.PI) / 180);
const pr = ([lon, lat]: readonly [number, number]): [number, number] => [41 + (lon - 42.8) * KX, 18 + (42.3 - lat) * KY];
const rebours = (p: Pts): Pts => [...p].reverse();

// Les frontières communes, écrites une fois.
const AM_GE: Pts = [[43.47, 41.12], [44.2, 41.2], [44.8, 41.2], [45.0, 41.3]];
const AM_AZ: Pts = [
  [45.0, 41.3], [45.3, 41.05], [45.55, 40.9], [45.6, 40.7], [45.95, 40.4], [45.9, 40.2], [45.85, 39.95], [46.2, 39.75], [46.45, 39.6], [46.6, 39.25],
  [46.54, 38.87],
];
const AM_IR: Pts = [[46.54, 38.87], [46.3, 38.88], [46.1, 38.88]];
const AM_NK: Pts = [[46.1, 38.88], [46.05, 39.25], [45.8, 39.55], [45.45, 39.82], [45.1, 39.78], [44.78, 39.72]];
const AM_TR: Pts = [[44.78, 39.72], [44.6, 39.85], [44.3, 40.03], [43.75, 40.1], [43.65, 40.5], [43.6, 40.8], [43.47, 41.12]];
const NK_IR: Pts = [[46.1, 38.88], [45.8, 38.92], [45.6, 38.95], [45.3, 39.15], [45.05, 39.35], [44.82, 39.62]];
const NK_TR: Pts = [[44.82, 39.62], [44.77, 39.71], [44.78, 39.72]];
const IR_TR: Pts = [[44.82, 39.62], [44.6, 39.4], [44.4, 39.0], [44.25, 38.4], [44.3, 37.9], [44.6, 37.5], [44.78, 37.14]];
const AZ_GE: Pts = [[46.45, 41.9], [46.25, 41.75], [46.5, 41.35], [46.45, 41.05], [45.9, 41.2], [45.4, 41.42], [45.07, 41.32], [45.0, 41.3]];
const AZ_RU: Pts = [[46.45, 41.9], [46.75, 41.85], [47.25, 41.6], [47.86, 41.22], [48.2, 41.5], [48.58, 41.84]];
const AZ_CASP: Pts = [
  [48.58, 41.84], [49.1, 41.4], [49.5, 40.65], [50.0, 40.6], [50.37, 40.45], [50.0, 40.35], [49.87, 40.37], [49.5, 40.15], [49.4, 39.9], [49.3, 39.5],
  [49.4, 39.3], [49.0, 39.05], [48.85, 38.75], [48.87, 38.42],
];
const AZ_IR: Pts = [[48.87, 38.42], [48.6, 38.4], [48.35, 38.6], [48.05, 38.95], [48.3, 39.38], [47.85, 39.68], [47.4, 39.5], [47.0, 39.4], [46.85, 39.2], [46.54, 38.87]];
const IR_CASP: Pts = [[48.87, 38.42], [48.9, 38.0], [49.1, 37.6], [50.0, 37.3], [53.5, 36.8]];

const TURQUIE: Pts = [[40.0, 42.5], [41.55, 41.5], [42.5, 41.45], [42.8, 41.58], [43.47, 41.12], ...rebours(AM_TR).slice(1), ...rebours(NK_TR).slice(1), ...IR_TR.slice(1), [40.0, 37.0]];
const IRAN: Pts = [...rebours(NK_IR), ...rebours(AM_IR).slice(1), ...rebours(AZ_IR).slice(1), ...IR_CASP.slice(1), [53.5, 36.5], [42.0, 36.5], ...rebours(IR_TR).slice(0, -1)];
const GEORGIE: Pts = [[41.55, 41.5], [41.6, 43.5], [45.5, 43.5], [45.7, 42.5], ...AZ_GE, ...rebours(AM_GE).slice(1), [42.8, 41.58], [42.5, 41.45]];
const RUSSIE: Pts = [[45.5, 43.5], [49.0, 43.5], [48.9, 42.3], ...rebours(AZ_RU), [45.7, 42.5]];
const CASPIENNE: Pts = [...AZ_CASP, ...IR_CASP.slice(1), [53.5, 43.0], [48.9, 42.3]];
const AZERBAIDJAN: Pts = [...rebours(AZ_GE), ...AZ_RU.slice(1), ...AZ_CASP.slice(1), ...AZ_IR.slice(1), ...rebours(AM_AZ).slice(1, -1)];
const ARMENIE: Pts = [...AM_GE, ...AM_AZ.slice(1), ...AM_IR.slice(1), ...AM_NK.slice(1), ...AM_TR.slice(1, -1)];
const NAKHITCHEVAN: Pts = [...rebours(AM_NK), ...NK_IR.slice(1), ...NK_TR.slice(1, -1)];

// Peints dans cet ordre : le dernier l'emporte.
const ZONES = [TURQUIE, IRAN, GEORGIE, RUSSIE, CASPIENNE, AZERBAIDJAN, ARMENIE, NAKHITCHEVAN];
const [TR, IR, GE, RU, CA, AZ, AM, NK] = ZONES.map((_, k) => k + 1);

// Un masque des zones au demi-pixel, rempli une fois par lignes de balayage, et la distance au bord de chaque case.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: Pts[]) {
  const zone = new Uint8Array(W * H);
  zones.forEach((ll, z) => {
    const poly = ll.map(pr);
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
const CARTE = aLaDemande(() => raster(ZONES));
const CADRE = [18, 12, 342, 226] as const;
const fondu = (x: number, y: number) => Math.max(0, Math.min(1, (x - CADRE[0]) / 14, (CADRE[2] - x) / 14, (y - CADRE[1]) / 14, (CADRE[3] - y) / 14));
const boite = (pts: Pts): [number, number, number, number] => {
  const xy = pts.map(pr);
  return [
    Math.max(CADRE[0], Math.min(...xy.map((p) => p[0]))), Math.max(CADRE[1], Math.min(...xy.map((p) => p[1]))),
    Math.min(CADRE[2], Math.max(...xy.map((p) => p[0]))), Math.min(CADRE[3], Math.max(...xy.map((p) => p[1]))),
  ];
};

// Les étiquettes, et le point de contact avec la Turquie.
const ETIQUETTE_AM = pr([44.85, 40.45]);
const ETIQUETTE_NK = pr([45.35, 38.62]);
const TURC = pr([44.795, 39.67]);
const CENTRE_NK = pr([45.45, 39.35]);
const libre = (x: number, y: number) =>
  !(Math.abs(x - ETIQUETTE_AM[0]) < 30 && Math.abs(y - ETIQUETTE_AM[1]) < 8) && !(Math.abs(x - ETIQUETTE_NK[0]) < 46 && Math.abs(y - ETIQUETTE_NK[1]) < 9);

function pays(P: Pinceau, z: number, c: Couleur, fond: number, d: number, bord = 1.8) {
  P.semer((x, y) => CARTE().zone(x, y) === z && libre(x, y), boite(ZONES[z - 1]), {
    d,
    r: (x, y) => 0.5 + 0.35 * Math.exp(-CARTE().bord(x, y) / 1.6),
    c,
    proba: (x, y) => fondu(x, y) * (fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / bord)),
    t: (x, y) => (0.3 * dist(x, y, CENTRE_NK[0], CENTRE_NK[1])) / 300,
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : la Turquie, l'Iran, la Géorgie, la Russie, pâles ; la Caspienne.
  for (const z of [TR, IR, GE, RU]) pays(P, z, "gris", 0.03, 2.2, 1.2);
  pays(P, CA, "bleu", 0.12, 2.0, 1.5);
  // L'Azerbaïdjan.
  P.etape("souffle");
  pays(P, AZ, "gris", 0.2, 1.7);
  // L'Arménie, en travers.
  P.etape("souffle");
  pays(P, AM, "encre", 0.25, 1.6);
  P.texte(ETIQUETTE_AM[0], ETIQUETTE_AM[1] + 1, "Arménie", { police: "sans", gras: true, taille: 12, c: "encre" });
  // De l'autre côté, coincé contre l'Iran et la Turquie : le Nakhitchevan.
  P.etape("carillon");
  pays(P, NK, "rose", 0.4, 1.2, 2.4);
  P.cercle(TURC[0], TURC[1], 6.5, { pas: 1.6, r: 0.7, c: "rose", t0: 0.2, t1: 0.35 });
  P.texte(ETIQUETTE_NK[0], ETIQUETTE_NK[1] + 1, "Nakhitchevan", { police: "sans", gras: true, taille: 14, c: "rose" });
};

// Le Nakhitchevan bat doucement, son cercle turc avec lui ; la Caspienne ondule.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") return [0, 0, 1 + 0.3 * Math.max(0, Math.sin(t * 2.4)), 1];
  if (p.c === "bleu") return [0, 0.9 * Math.sin(t * 1.4 + p.x * 0.08), 1, 1];
  return [0, 0, 1, 1];
};
