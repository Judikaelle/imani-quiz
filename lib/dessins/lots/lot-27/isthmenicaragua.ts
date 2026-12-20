/* b2a708fe-6bbc-4192-9ccf-5c4673e9a349 — Quel est le pays le plus vaste d'Amérique centrale ? → Le Nicaragua. L'isthme, du Guatemala au Panama, sur une même carte : le Honduras et ses 112 000 km², puis le Nicaragua, plus grand, ses 130 000 km² et son lac. */
import { aLaDemande, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "isthmenicaragua";

// Projection simple : x suit la longitude × cos 13°, y suit −latitude ; 20 unités par degré. À cette latitude, les aires
// se comparent : Nicaragua / Honduras = 1,14 sur la carte (128 000 et 112 000 km² calculés sur ces contours), pour 130 000 / 112 000 = 1,16.
const K = 20, COS = Math.cos((13 * Math.PI) / 180);
type Pts = [number, number][];
const pr = (lat: number, lon: number): [number, number] => [184 + (lon + 84.75) * K * COS, 120 - (lat - 12.85) * K];
const carte = (pts: Pts): Pts => pts.map(([lat, lon]) => pr(lat, lon));
const rebours = (p: Pts): Pts => [...p].reverse();

// Les frontières, de mémoire (latitude, longitude), chacune écrite une fois et partagée par ses deux pays.
const GT_HN: Pts = [[15.72, -88.21], [15.2, -88.7], [14.8, -89.15], [14.42, -89.36]];
const GT_SV: Pts = [[14.42, -89.36], [14.2, -89.6], [13.9, -89.9], [13.73, -90.1]];
const SV_HN: Pts = [[14.42, -89.36], [14.35, -89.0], [14.05, -88.55], [13.95, -88.0], [13.75, -87.75], [13.4, -87.8]];
const HN_NI: Pts = [
  [14.99, -83.15], [14.74, -83.97], [14.62, -84.5], [14.38, -85.0], [14.12, -85.5], [13.95, -86.0], [13.8, -86.5], [13.45, -86.8],
  [13.2, -87.1], [13.05, -87.3],
];
const NI_CR: Pts = [[10.93, -83.7], [10.72, -83.9], [10.78, -84.2], [10.95, -84.5], [11.0, -84.9], [11.2, -85.3], [11.2, -85.6], [11.07, -85.71]];
const CR_PA: Pts = [[9.57, -82.56], [9.45, -82.85], [9.0, -82.75], [8.6, -82.85], [8.03, -82.88]];
const GT_BZ: Pts = [[17.82, -89.15], [15.9, -89.22], [15.89, -88.91]];

const GUATEMALA = carte([
  [14.53, -92.23], [15.25, -92.1], [16.07, -91.73], [16.07, -90.44], [16.5, -90.45], [17.25, -91.43], [17.25, -90.98], [17.82, -90.98],
  ...GT_BZ, [15.73, -88.6], ...GT_HN.slice(0, -1), ...GT_SV, [13.92, -90.82], [14.1, -91.4],
]);
const BELIZE = carte([...GT_BZ, [16.1, -88.75], [16.5, -88.4], [17.0, -88.3], [17.5, -88.2], [18.2, -88.1], [18.48, -88.3], [17.95, -89.0]]);
const SALVADOR = carte([...SV_HN, [13.15, -87.9], [13.2, -88.5], [13.3, -89.0], [13.5, -89.5], ...rebours(GT_SV).slice(0, -1)]);
const HONDURAS = carte([
  ...GT_HN, ...SV_HN.slice(1), [13.25, -87.55], ...rebours(HN_NI), [15.3, -83.6], [15.75, -84.5], [15.98, -85.0],
  [15.92, -85.95], [15.78, -86.8], [15.78, -87.45], [15.85, -87.95],
]);
const NICARAGUA = carte([
  ...HN_NI, [12.95, -87.45], [12.98, -87.68], [12.75, -87.45], [12.48, -87.18], [12.2, -86.8], [11.9, -86.5], [11.5, -86.1], [11.25, -85.88],
  ...rebours(NI_CR), [11.5, -83.8], [12.0, -83.75], [12.4, -83.55], [13.0, -83.47], [14.03, -83.38],
]);
const COSTA_RICA = carte([
  ...NI_CR, [10.9, -85.9], [10.4, -85.85], [9.9, -85.65], [9.55, -85.1], [9.95, -84.75], [9.45, -84.2], [9.0, -83.75], [8.4, -83.7],
  [8.6, -83.4], ...rebours(CR_PA), [10.0, -83.03], [10.55, -83.5],
]);
const PANAMA = carte([
  ...CR_PA, [8.2, -82.3], [8.1, -81.6], [7.6, -81.2], [7.2, -80.6], [7.47, -80.0], [8.2, -80.45], [8.6, -79.9], [8.97, -79.53],
  [8.4, -78.3], [7.9, -78.4], [7.2, -77.9], [7.5, -77.6], [8.2, -77.2], [8.68, -77.37], [9.3, -78.3], [9.55, -78.95], [9.36, -79.9],
  [9.0, -81.0], [8.95, -81.6], [9.0, -82.0], [9.34, -82.24],
]);
const LAC = carte([[12.05, -85.85], [12.1, -85.5], [11.8, -85.05], [11.5, -84.85], [11.15, -84.75], [11.1, -84.95], [11.4, -85.5], [11.55, -85.72], [11.9, -85.95]]);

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
// 1 à 7 : les pays, du Guatemala au Panama ; 8 le lac Nicaragua.
const CARTE = aLaDemande(() => raster([[GUATEMALA], [BELIZE], [SALVADOR], [HONDURAS], [NICARAGUA], [COSTA_RICA], [PANAMA], [LAC]]));

const ETIQ_HN: [number, number] = [160, 44], ETIQ_NI: [number, number] = [212, 120];
const pays = (P: Parameters<Dessin>[0], zones: number[], c: "pale" | "gris" | "rose", fond: number, r = 0.7) =>
  P.semer((x, y) => zones.includes(CARTE().zone(x, y)), [0, 0, 360, 240], {
    d: 1.5,
    r,
    c,
    proba: (x, y) => fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 1.8),
    t: (x) => (0.3 * x) / 360,
  });

export const dessin: Dessin = (P) => {
  // Le décor : les cinq autres pays de l'isthme.
  pays(P, [1, 2, 3, 6, 7], "pale", 0.12, 0.65);
  // Le Honduras.
  P.etape("souffle");
  pays(P, [4], "gris", 0.18);
  P.texte(ETIQ_HN[0], ETIQ_HN[1], "112 000 km²", { police: "sans", gras: true, taille: 14, c: "gris" });
  // Le Nicaragua, plus grand, et son lac.
  P.etape("carillon");
  pays(P, [5], "rose", 0.22);
  P.semer((x, y) => CARTE().zone(x, y) === 8, [150, 125, 205, 160], { d: 1.3, r: 0.7, c: "bleu", proba: (x, y) => 0.3 + 0.7 * Math.exp(-CARTE().bord(x, y) / 1.5) });
  P.texte(ETIQ_NI[0], ETIQ_NI[1], "130 000 km²", { aligne: "left", police: "sans", gras: true, taille: 15, c: "rose" });
};

// Le Nicaragua bat doucement ; une vague traverse son lac.
export const vie: Vie = vies.selon(
  [(p) => p.c === "bleu", vies.vague({ v: 30, long: 220, ampl: 0.7, large: 40 })],
  [(p) => p.c === "rose", vies.respire(160, 112, { ampl: 0.02, v: 2 })],
);
