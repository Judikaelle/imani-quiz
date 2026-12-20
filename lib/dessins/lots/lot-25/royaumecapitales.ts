/* d5cb8240-997f-432c-8177-76feb2a140e9 — Quelle est la capitale du Royaume-Uni ? → Londres. Les quatre nations du Royaume-Uni en pointillé, frontières comprises : Édimbourg, Cardiff et Belfast s'allument chacune dans la sienne, puis Londres, au carillon, pour le royaume entier. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "royaumecapitales";

// Projection simple : x suit la longitude × cos(54,3°), y suit −latitude ; 24 unités par degré de latitude.
const K = 24, COS = Math.cos((54.3 * Math.PI) / 180);
const pr = ([lat, lon]: readonly [number, number]): [number, number] => [40 + (lon + 10.5) * COS * K, 14 + (58.75 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(pr);

// La Grande-Bretagne, de mémoire (latitude, longitude), de Douvres vers l'ouest puis le nord, l'est et le sud.
// Trois points y sont des bouts de frontière : l'embouchure de la Wye, l'estuaire de la Dee, celui de la Sark.
const GB: [number, number][] = [
  [51.13, 1.37], [50.91, 0.98], [50.73, 0.25], [50.82, -0.14], [50.72, -0.79], [50.8, -1.1], [50.75, -1.5], [50.7, -1.9], [50.58, -2.06],
  [50.51, -2.46], [50.72, -2.94], [50.61, -3.41], [50.22, -3.64], [50.36, -4.14], [49.96, -5.2], [50.07, -5.71], [50.21, -5.48], [50.42, -5.08],
  [51.02, -4.53], [51.08, -4.2], [51.25, -3.78], [51.2, -3.4], [51.35, -2.98], [51.5, -2.7], [51.68, -2.45],
  [51.61, -2.66], // la Wye
  [51.55, -2.95], [51.45, -3.16], [51.4, -3.5], [51.6, -3.94], [51.57, -4.32], [51.72, -4.45], [51.6, -4.92], [51.9, -5.31], [52.1, -4.7],
  [52.41, -4.09], [52.54, -4.05], [52.88, -4.4], [52.76, -4.79], [53.0, -4.4], [53.14, -4.32], [53.31, -4.63], [53.42, -4.4], [53.3, -4.05],
  [53.34, -3.87], [53.36, -3.32],
  [53.21, -3.02], // la Dee
  [53.37, -3.18], [53.42, -3.05], [53.55, -3.08], [53.82, -3.06], [54.07, -2.85], [54.1, -3.23], [54.51, -3.64], [54.64, -3.57], [54.87, -3.39],
  [54.95, -3.21],
  [54.98, -3.05], // la Sark
  [55.0, -3.27], [54.87, -3.6], [54.78, -4.07], [54.68, -4.39], [54.85, -4.6], [54.63, -4.86], [55.01, -5.16], [55.46, -4.63], [55.95, -4.76],
  [55.6, -5.35], [55.29, -5.79], [56.0, -5.6], [56.41, -5.47], [56.73, -6.23], [57.0, -5.83], [57.28, -5.71], [57.6, -5.8], [57.9, -5.16],
  [58.3, -5.3], [58.63, -5.0], [58.57, -4.75], [58.6, -3.52], [58.67, -3.38], [58.64, -3.03], [58.44, -3.09], [58.12, -3.65], [57.88, -4.0],
  [57.87, -3.77], [57.48, -4.22], [57.59, -3.87], [57.72, -3.28], [57.68, -2.96], [57.7, -2.0], [57.5, -1.78], [57.15, -2.08], [56.96, -2.2],
  [56.71, -2.46], [56.47, -2.72], [56.46, -2.97], [56.28, -2.58], [56.03, -3.6], [55.98, -3.18], [56.06, -2.72], [56.0, -2.52], [55.92, -2.14],
  [55.81, -2.03], // la frontière, au nord de Berwick
  [55.6, -1.71], [55.33, -1.57], [55.02, -1.42], [54.91, -1.37], [54.69, -1.18], [54.49, -0.61], [54.28, -0.39], [54.12, -0.08], [53.91, -0.16],
  [53.58, 0.11], [53.7, -0.3], [53.57, -0.07], [53.34, 0.26], [53.1, 0.33], [52.83, 0.1], [52.95, 0.49], [52.93, 1.3], [52.6, 1.73], [52.48, 1.76],
  [52.08, 1.58], [51.86, 1.28], [51.79, 1.15], [51.6, 0.95], [51.53, 0.71], [51.48, 0.3], [51.44, 0.76], [51.36, 1.03], [51.37, 1.44], [51.22, 1.4],
];
// Les grandes îles écossaises de l'ouest : Lewis et Harris, Skye, Mull, Islay.
const HEBRIDES: [number, number][][] = [
  [[58.52, -6.26], [58.3, -6.15], [58.0, -6.4], [57.75, -6.75], [57.75, -7.05], [58.0, -7.1], [58.25, -7.05], [58.45, -6.5]],
  [[57.7, -6.3], [57.5, -6.1], [57.27, -5.75], [57.05, -5.95], [57.2, -6.45], [57.45, -6.75], [57.65, -6.6]],
  [[56.62, -6.15], [56.45, -5.7], [56.3, -6.1], [56.32, -6.4], [56.5, -6.35]],
  [[55.92, -6.15], [55.62, -6.08], [55.68, -6.5], [55.88, -6.42]],
];
const iDe = (lat: number, lon: number) => GB.findIndex(([a, b]) => a === lat && b === lon);
const WYE = iDe(51.61, -2.66), DEE = iDe(53.21, -3.02), SARK = iDe(54.98, -3.05), BERWICK = iDe(55.81, -2.03);
// La frontière galloise, de la Dee à la Wye ; l'écossaise, de la Sark à Berwick.
const GALLES_ANGLETERRE: [number, number][] = [
  [53.1, -2.92], [52.97, -2.78], [52.87, -3.02], [52.78, -3.08], [52.66, -3.05], [52.56, -3.1], [52.34, -3.05], [52.2, -3.03], [52.07, -3.13], [51.92, -2.97], [51.81, -2.71],
];
const ECOSSE_ANGLETERRE: [number, number][] = [[55.14, -2.82], [55.27, -2.66], [55.35, -2.48], [55.45, -2.3], [55.47, -2.17], [55.65, -2.26], [55.72, -2.12]];
const ECOSSE = [...GB.slice(SARK, BERWICK + 1), ...[...ECOSSE_ANGLETERRE].reverse()];
const GALLES = [...GB.slice(WYE, DEE + 1), ...GALLES_ANGLETERRE];
const ANGLETERRE = [...GB.slice(BERWICK), ...GB.slice(0, WYE + 1), ...[...GALLES_ANGLETERRE].reverse(), ...GB.slice(DEE, SARK + 1), ...ECOSSE_ANGLETERRE];

// L'île d'Irlande, de Malin Head vers l'est ; deux points sont les bouts de la frontière : le lough Foyle et le lough de Carlingford.
const IRLANDE: [number, number][] = [
  [55.38, -7.37], [55.27, -7.05], [55.2, -7.0], [55.1, -7.18],
  [55.05, -7.27], // le Foyle
  [55.09, -7.08], [55.19, -6.95], [55.2, -6.65], [55.23, -6.15], [55.05, -5.97], [54.86, -5.8], [54.77, -5.69], [54.63, -5.9], [54.67, -5.67],
  [54.64, -5.53], [54.32, -5.45], [54.22, -5.66], [54.21, -5.89], [54.05, -6.0], [54.09, -6.2],
  [54.11, -6.29], // Carlingford
  [54.03, -6.13], [53.98, -6.35], [53.79, -6.22], [53.58, -6.1], [53.38, -6.06], [53.33, -6.22], [53.27, -6.1], [52.96, -5.99], [52.79, -6.14],
  [52.56, -6.19], [52.33, -6.38], [52.17, -6.36], [52.12, -6.93], [52.08, -7.6], [51.94, -7.84], [51.8, -8.25], [51.6, -8.53], [51.53, -8.95],
  [51.45, -9.82], [51.6, -10.2], [51.85, -9.8], [51.78, -10.33], [51.92, -10.35], [52.1, -9.85], [52.1, -10.46], [52.27, -10.2], [52.27, -9.85],
  [52.42, -9.94], [52.56, -9.93], [52.85, -9.44], [52.95, -9.47], [53.15, -9.27], [53.25, -9.0], [53.24, -9.3], [53.4, -10.2], [53.6, -9.9],
  [53.95, -10.2], [54.3, -10.0], [54.33, -9.35], [54.22, -9.2], [54.3, -8.6], [54.47, -8.45], [54.48, -8.28], [54.65, -8.1], [54.63, -8.7],
  [54.85, -8.5], [54.98, -8.5], [55.15, -8.28], [55.22, -7.98], [55.27, -7.63], [55.05, -7.55], [55.28, -7.52],
];
const FOYLE = 4, CARLINGFORD = 20;
// La frontière de l'Irlande du Nord, du Foyle à Carlingford, par l'ouest du Fermanagh.
const FRONTIERE_IRLANDAISE: [number, number][] = [
  [55.03, -7.38], [54.83, -7.47], [54.7, -7.62], [54.55, -7.83], [54.47, -8.05], [54.42, -8.15], [54.3, -7.95], [54.29, -7.87], [54.17, -7.62],
  [54.12, -7.4], [54.2, -7.2], [54.35, -6.92], [54.29, -6.85], [54.15, -6.75], [54.08, -6.61], [54.08, -6.45],
];
const IRLANDE_DU_NORD = [...IRLANDE.slice(FOYLE, CARLINGFORD + 1), ...[...FRONTIERE_IRLANDAISE].reverse()];

const LONDRES = pr([51.507, -0.128]);
// Les trois autres capitales : Édimbourg, Cardiff, Belfast.
const EDIMBOURG = pr([55.95, -3.19]), CARDIFF = pr([51.48, -3.18]), BELFAST = pr([54.6, -5.93]);

// Un masque raster, calculé une fois : la zone de chaque demi-pixel (remplissage par lignes de balayage),
// et sa distance au changement de zone le plus proche (transformée de chanfrein).
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: [[number, number][], number][]) {
  const zone = new Uint8Array(W * H);
  zones.forEach(([poly, z]) => {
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
// 1 l'Angleterre, 2 l'Écosse, 3 le pays de Galles, 4 l'Irlande du Nord, 5 l'Irlande ; 0 la mer.
// L'Irlande du Nord se peint par-dessus l'île entière.
const CARTE = aLaDemande(() => raster([
  [carte(IRLANDE), 5],
  [carte(IRLANDE_DU_NORD), 4],
  [carte(ANGLETERRE), 1],
  [carte(ECOSSE), 2],
  ...HEBRIDES.map((ile): [[number, number][], number] => [carte(ile), 2]),
  [carte(GALLES), 3],
]));
if (FOYLE !== 4 || IRLANDE[CARLINGFORD][1] !== -6.29) throw new Error("royaumecapitales : les bouts de la frontière irlandaise ont bougé");


/** Une terre : serrée le long de ses côtes et de ses frontières, clairsemée dedans ; un liseré vide sépare deux nations. */
function terre(P: Pinceau, z: number, bord: Couleur, fond: number) {
  P.semer((x, y) => CARTE().zone(x, y) === z && CARTE().bord(x, y) >= 0.9, [30, 8, 230, 236], {
    d: 1.4,
    r: (x, y) => (CARTE().bord(x, y) < 2.2 ? 0.72 : 0.58),
    c: (x, y) => (CARTE().bord(x, y) < 2.2 ? bord : "pale"),
    proba: (x, y) => fond + (1 - fond) * Math.exp(-(CARTE().bord(x, y) - 0.9) / 1.6),
  });
}

export const dessin: Dessin = (P) => {
  if (CARTE().zone(...EDIMBOURG) !== 2 || CARTE().zone(...CARDIFF) !== 3 || CARTE().zone(...BELFAST) !== 4 || CARTE().zone(...LONDRES) !== 1)
    throw new Error("royaumecapitales : une capitale est hors de sa nation");
  // Le décor : les quatre nations du Royaume-Uni, et l'Irlande, plus pâle, à part.
  for (const z of [1, 2, 3, 4]) terre(P, z, "gris", 0.2);
  terre(P, 5, "pale", 0.1);
  // Chaque nation a sa capitale : Édimbourg pour l'Écosse…
  P.etape("goutte");
  P.bille(EDIMBOURG[0], EDIMBOURG[1], 3.6, "encre", 0);
  P.texte(EDIMBOURG[0] + 22, EDIMBOURG[1] - 6, "Édimbourg", { police: "sans", gras: true, taille: 13, c: "encre", aligne: "left" });
  // … Cardiff pour le pays de Galles, Belfast pour l'Irlande du Nord.
  for (const [x, y] of [CARDIFF, BELFAST]) {
    P.etape("goutte");
    P.bille(x, y, 3.6, "encre", 0);
  }
  // Londres, capitale du royaume entier.
  P.etape("carillon");
  P.bille(LONDRES[0], LONDRES[1], 6, "rose", 0);
  P.texte(LONDRES[0] + 30, LONDRES[1] + 6, "Londres", { police: "sans", gras: true, taille: 18, c: "rose", aligne: "left" });
};

// Les trois capitales clignent tour à tour ; Londres bat, plus fort.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") return [0, 0, 1 + 0.22 * Math.max(0, Math.sin(t * 2.4)), 1];
  if (p.c !== "encre") return [0, 0, 1, 1];
  const u = (t * 0.8) % 3;
  const k = Math.floor(u);
  return [0, 0, k === p.e - 1 ? 1 + 0.5 * Math.sin(Math.PI * (u - k)) : 1, 1];
};
