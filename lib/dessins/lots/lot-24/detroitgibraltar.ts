/* 39a5cccd-8a8a-4490-a55a-bc0637a2caa5 — Quel détroit sépare l'Europe de l'Afrique entre l'Espagne et le Maroc ? → Le détroit de Gibraltar. La carte du détroit, de Trafalgar à Ceuta : l'Espagne au nord, le Maroc au sud, l'eau qui passe entre les deux, et au carillon les 14 km du point le plus étroit. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "detroitgibraltar";

// Projection simple : x suit la longitude × cos(36°), y suit −latitude.
const LAT0 = 35.98, LON0 = -5.52, S = 400, COS = Math.cos((36 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon - LON0) * COS * S, 120 - (lat - LAT0) * S];
const KM = S / 111.2; // pixels par kilomètre (en latitude)

// La côte espagnole, d'ouest en est (latitude, longitude), refermée par le nord hors du cadre.
const ESPAGNE: [number, number][] = [
  [36.3, -6.2], [36.26, -6.1], [36.18, -6.035], [36.19, -5.96], [36.18, -5.92], [36.13, -5.85], [36.09, -5.78], [36.06, -5.72], [36.03, -5.66], [36.0, -5.61],
  [36.012, -5.575], [36.03, -5.52], [36.05, -5.47], [36.075, -5.43], [36.1, -5.44], [36.13, -5.445], [36.17, -5.42], [36.18, -5.39], [36.16, -5.36],
  [36.14, -5.36], [36.12, -5.353], [36.11, -5.345], [36.125, -5.338], [36.15, -5.34], [36.17, -5.345], [36.22, -5.31], [36.28, -5.25], [36.3, -5.2], [36.3, -6.2],
];
// La côte marocaine, de l'Atlantique à la Méditerranée, refermée par le sud.
const MAROC: [number, number][] = [
  [35.6, -6.2], [35.6, -6.0], [35.7, -5.95], [35.79, -5.925], [35.78, -5.87], [35.79, -5.81], [35.77, -5.79], [35.8, -5.75], [35.83, -5.66], [35.84, -5.56],
  [35.88, -5.51], [35.905, -5.48], [35.9, -5.44], [35.91, -5.4], [35.89, -5.37], [35.895, -5.33], [35.9, -5.285], [35.885, -5.3], [35.87, -5.33], [35.85, -5.35],
  [35.75, -5.34], [35.68, -5.32], [35.68, -5.28], [35.6, -5.26],
];
const NORD = ESPAGNE.map(pt), SUD = MAROC.map(pt);
// Le point le plus étroit : la paire la plus proche entre les deux côtes.
const [A, B] = (() => {
  let m = Infinity, best: [[number, number], [number, number]] = [NORD[0], SUD[0]];
  for (const a of NORD.slice(2, -3)) for (const b of SUD.slice(2, -1)) {
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (d < m) { m = d; best = [a, b]; }
  }
  return best;
})();
const LARGEUR_KM = Math.hypot(A[0] - B[0], A[1] - B[1]) / KM;
if (Math.abs(LARGEUR_KM - 14) > 1) throw new Error(`detroitgibraltar : le passage fait ${LARGEUR_KM.toFixed(1)} km sur la carte`);

const ROCHER = pt([36.135, -5.35]);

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
// Les deux terres : 1 l'Europe, 2 l'Afrique, 0 la mer. Le bord du cadre n'est pas une côte.
const CARTE = aLaDemande(() => raster([NORD, SUD]));
const dansLeCadre = (x: number, y: number) => x > 3 && x < 357 && y > 3 && y < 237;
/** Une terre : serrée le long de sa côte, clairsemée dedans, coupée au bord du cadre. */
function terre(P: Pinceau, z: number, c: Couleur) {
  P.semer((x, y) => dansLeCadre(x, y) && CARTE().zone(x, y) === z, [3, 3, 357, 237], {
    d: 1.8,
    r: 0.7,
    c,
    proba: (x, y) => 0.16 + 0.84 * Math.exp(-CARTE().bord(x, y) / 4),
    t: (x) => (0.3 * x) / 360,
  });
}
// Les deux étiquettes, que l'eau laisse libres.
const libre = (x: number, y: number) => !(x > 247 && x < 322 && y > 73 && y < 92) && !(x > 124 && x < 180 && y > 114 && y < 136);

export const dessin: Dessin = (P) => {
  // L'Europe au nord.
  P.etape("souffle");
  terre(P, 1, "encre");
  // L'Afrique au sud.
  P.etape("souffle");
  terre(P, 2, "orange");
  P.texte(ROCHER[0] + 16, ROCHER[1] + 24, "Gibraltar", { police: "sans", gras: true, taille: 13, c: "encre", aligne: "left" });
  // L'eau, de l'Atlantique à la Méditerranée.
  P.etape("goutte");
  const dansLaMer = (x: number, y: number) => dansLeCadre(x, y) && CARTE().zone(x, y) === 0 && libre(x, y);
  P.semer(dansLaMer, [3, 3, 357, 237], {
    d: 4,
    r: 0.75,
    c: "bleu",
    proba: (x, y) => 0.15 + 0.85 * Math.exp(-CARTE().bord(x, y) / 10),
    t: (x) => (0.35 * x) / 360,
  });
  // Au plus étroit : 14 km.
  P.etape("carillon");
  const n = 14;
  for (let k = 0; k <= n; k++) P.point(A[0] + ((B[0] - A[0]) * k) / n, A[1] + ((B[1] - A[1]) * k) / n, k === 0 || k === n ? 1.6 : 1.1, "rose", (0.25 * k) / n);
  P.texte((A[0] + B[0]) / 2 - 10, (A[1] + B[1]) / 2, "14 km", { police: "sans", gras: true, taille: 16, c: "rose", aligne: "right" });
};

// L'eau de l'Atlantique entre en Méditerranée : une vague passe d'ouest en est.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "bleu") return [0, 0, 1, 1];
  const u = p.x - (((t * 70) % 420) - 30);
  return [0.8 * Math.exp(-(u * u) / 900), 0, 1 + 0.6 * Math.exp(-(u * u) / 300), 1];
};
