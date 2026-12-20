/* 49d074bd-9928-42e0-8d1b-0d9223422085 — Quelle est la capitale des États-Unis ? → Washington. Le Potomac sépare le Maryland de la Virginie ; le carré du district fédéral, taillé à cheval sur les deux en 1790, s'allume, puis le point de la capitale. */
import { aLaDemande, distSeg, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "capitalewashington";

// Projection simple : x suit la longitude × cos 38,85°, y suit −latitude ; 280 unités par degré de latitude.
const K = 280, COS = Math.cos((38.85 * Math.PI) / 180);
const pr = (lat: number, lon: number): [number, number] => [180 + (lon + 76.98) * K * COS, 120 - (lat - 38.85) * K];
type Pts = [number, number][];
const carte = (pts: Pts): Pts => pts.map(([lat, lon]) => pr(lat, lon));

// Le Potomac, de mémoire, en (latitude, longitude) : de Harpers Ferry à Great Falls, Georgetown, Alexandria, Mount Vernon et Quantico.
const POTOMAC = carte([
  [39.32, -77.73], [39.27, -77.54], [39.22, -77.46], [39.16, -77.51], [39.08, -77.38], [39.06, -77.33], [39.0, -77.25], [38.95, -77.15],
  [38.93, -77.12], [38.903, -77.065], [38.88, -77.045], [38.855, -77.028], [38.79, -77.04], [38.71, -77.09], [38.66, -77.15], [38.6, -77.2],
  [38.52, -77.29], [38.43, -77.31], [38.36, -77.26],
]);
// La rive ouest de la baie de Chesapeake, du sud au nord : Calvert, Annapolis, l'embouchure du Patapsco.
const BAIE = carte([
  [38.36, -76.39], [38.48, -76.46], [38.6, -76.52], [38.72, -76.53], [38.83, -76.52], [38.92, -76.47], [38.98, -76.48], [39.01, -76.4],
  [39.1, -76.43], [39.2, -76.42], [39.35, -76.35],
]);
// Le district de 1790 : un carré de dix milles sur la pointe, dont les quatre bornes d'angle sont connues ; le Capitole.
const DISTRICT = carte([[38.9955, -77.041], [38.893, -76.9094], [38.7907, -77.0409], [38.8933, -77.172]]);
const CAPITOLE = pr(38.8899, -77.0091);

// Le Maryland au nord et à l'est du fleuve, jusqu'à la baie ; la Virginie au sud et à l'ouest.
const MARYLAND: Pts = [...POTOMAC, ...BAIE, [BAIE[BAIE.length - 1][0], -30], [POTOMAC[0][0], -30]];
const VIRGINIE: Pts = [...POTOMAC, [-30, 260], [-30, -30], [POTOMAC[0][0], -30]];
const EAU: Pts = [...BAIE, [400, -30], [400, 260]];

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
// 1 la Virginie, 2 le Maryland, 3 la baie, 4 le district (taillé dans les deux).
const CARTE = aLaDemande(() => raster([[VIRGINIE], [MARYLAND], [EAU], [DISTRICT]]));
// La carte s'arrête en ovale : ses coins (la Virginie-Occidentale, au-delà de Harpers Ferry) restent blancs.
const q = (x: number, y: number) => ((x - 180) / 170) ** 2 + ((y - 120) / 118) ** 2;
const ovale = (x: number, y: number) => q(x, y) < 1;
// Vers le bord de l'ovale, les grains s'éclaircissent.
const fondu = (x: number, y: number) => Math.max(0, Math.min(1, (1 - q(x, y)) / 0.3));

// Le fleuve, par tronçons ; il s'élargit vers l'aval, après Alexandria.
const SEGMENTS = POTOMAC.slice(1).map((b, k) => [POTOMAC[k], b] as const);
const largeur = (y: number) => 1.3 + Math.max(0, (y - 135) / 100) * 3.2;

const ETIQ_MD: [number, number] = [262, 52], ETIQ_VA: [number, number] = [84, 186];
const libre = (x: number, y: number) => !(Math.abs(x - ETIQ_MD[0]) < 38 && Math.abs(y - ETIQ_MD[1]) < 10) && !(Math.abs(x - ETIQ_VA[0]) < 32 && Math.abs(y - ETIQ_VA[1]) < 10);

export const dessin: Dessin = (P) => {
  // Le décor : la baie de Chesapeake, à l'est.
  P.semer((x, y) => CARTE().zone(x, y) === 3 && ovale(x, y), [250, 0, 360, 240], { d: 2.2, r: 0.6, c: "bleu", proba: (x, y) => (0.12 + 0.88 * Math.exp(-CARTE().bord(x, y) / 2)) * fondu(x, y) });
  // Le Maryland, au nord du fleuve.
  P.etape("souffle");
  P.semer((x, y) => CARTE().zone(x, y) === 2 && ovale(x, y) && libre(x, y), [12, 0, 340, 240], {
    d: 1.7,
    r: 0.7,
    c: "gris",
    proba: (x, y) => (0.14 + 0.86 * Math.exp(-CARTE().bord(x, y) / 2.4)) * fondu(x, y),
    t: (x) => (0.3 * x) / 360,
  });
  P.texte(ETIQ_MD[0], ETIQ_MD[1], "Maryland", { police: "sans", gras: true, taille: 14, c: "gris" });
  // La Virginie, au sud.
  P.etape("souffle");
  P.semer((x, y) => CARTE().zone(x, y) === 1 && ovale(x, y) && libre(x, y), [0, 0, 240, 240], {
    d: 1.7,
    r: 0.7,
    c: "violet",
    proba: (x, y) => (0.14 + 0.86 * Math.exp(-CARTE().bord(x, y) / 2.4)) * fondu(x, y),
    t: (x) => (0.3 * x) / 360,
  });
  P.texte(ETIQ_VA[0], ETIQ_VA[1], "Virginie", { police: "sans", gras: true, taille: 14, c: "violet" });
  // Le Potomac, leur frontière, de l'amont à l'aval.
  P.etape("souffle");
  // Un semis par tronçon, dans sa seule boîte : la distance ne se calcule qu'à un segment.
  for (const [a, b] of SEGMENTS)
    P.semer((x, y) => ovale(x, y) && distSeg(x, y, a, b) <= largeur(y), [Math.min(a[0], b[0]) - 6, Math.min(a[1], b[1]) - 6, Math.max(a[0], b[0]) + 6, Math.max(a[1], b[1]) + 6], {
      d: 1,
      r: 0.7,
      c: "bleu",
      t: (_x, y) => (0.4 * y) / 240,
    });
  // Le district, taillé dans les deux.
  P.etape("goutte");
  P.trace(DISTRICT, { ferme: true, pas: 1.3, r: 0.9, c: "rose", t0: 0, t1: 0.3 });
  P.semer((x, y) => CARTE().zone(x, y) === 4, [130, 70, 210, 145], { d: 2.1, r: 0.6, c: "rose", proba: () => 0.6 });
  // La capitale.
  P.etape("carillon");
  P.bille(CAPITOLE[0], CAPITOLE[1], 5, "encre", 0);
};

// Le fleuve coule vers la baie ; le carré du district bat doucement autour de la capitale.
export const vie: Vie = vies.selon(
  [(p) => p.e === 3, vies.vague({ axe: "y", v: 70, long: 240, ampl: 0.8, large: 220 })],
  [(p) => p.e >= 4, vies.respire(CAPITOLE[0], CAPITOLE[1], { ampl: 0.04, v: 2.2 })],
);
