/* 02f206c2-7028-46b0-b3e6-3231d2e25c77 — Quel texte secret, conclu en 1916 entre la France et le Royaume-Uni, a défini, en pleine Première Guerre mondiale, un partage d'influence sur les territoires arabes de l'Empire ottoman ? → Les accords Sykes-Picot. Le Levant et la Mésopotamie : une zone française au nord, une britannique au sud, et au carillon le trait droit qui les sépare, d'Acre à Kirkouk. Un schéma des deux zones, pas leur tracé exact. */
import { aLaDemande, distSeg, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "sykespicotligne";

// Projection simple : x suit la longitude × cos(33,7°), y suit −latitude ; 24 unités par degré de latitude.
const K = 24, COS = Math.cos((33.7 * Math.PI) / 180);
const pr = ([lat, lon]: readonly [number, number]): [number, number] => [22 + (lon - 33.5) * COS * K, 12 + (38.2 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(pr);

// La Méditerranée orientale, de mémoire (latitude, longitude) : la côte turque, le golfe d'Alexandrette, la Syrie, le Liban,
// la Palestine et le Sinaï ; refermée à l'ouest, hors du cadre.
const MEDITERRANEE: [number, number][] = [
  [36.14, 33.32], [36.32, 33.88], [36.6, 34.3], [36.8, 34.63], [36.85, 34.9], [36.56, 35.38], [36.77, 35.79], [36.85, 36.2], [36.59, 36.17],
  [36.41, 35.88], [36.08, 35.93], [35.85, 35.83], [35.52, 35.77], [35.36, 35.92], [35.18, 35.95], [34.89, 35.88], [34.45, 35.81], [34.25, 35.66],
  [34.12, 35.64], [33.9, 35.48], [33.56, 35.37], [33.27, 35.19], [33.12, 35.14], [32.93, 35.07], [32.82, 35.03], [32.83, 34.96], [32.69, 34.94],
  [32.5, 34.89], [32.33, 34.85], [32.08, 34.77], [31.8, 34.64], [31.67, 34.55], [31.52, 34.44], [31.3, 34.23], [31.13, 33.8], [31.08, 33.3],
  [31.0, 32.5], [36.2, 32.5],
];
const CHYPRE: [number, number][] = [
  [35.69, 34.59], [35.55, 34.4], [35.38, 34.1], [35.3, 33.95], [35.12, 33.94], [34.96, 34.08], [34.9, 33.63], [34.7, 33.25], [34.56, 33.03],
  [34.75, 32.4], [35.05, 32.3], [35.18, 32.9], [35.4, 32.92], [35.34, 33.32], [35.35, 33.7], [35.47, 34.1], [35.6, 34.4],
];
// Le fond du golfe Persique : le Chatt-el-Arab, la baie de Koweït.
const GOLFE: [number, number][] = [
  [30.05, 48.55], [29.9, 48.35], [29.75, 48.12], [29.55, 47.8], [29.45, 47.72], [29.38, 47.98], [29.2, 48.1], [29.0, 48.15], [28.8, 48.3],
  [28.8, 50], [30.15, 50], [30.1, 49.1], [30.0, 48.85],
];
// Les deux bouts du trait : Acre, sur la côte, et Kirkouk.
const ACRE = pr([32.93, 35.07]), KIRKOUK = pr([35.47, 44.39]);
// Le Jourdain, à peu près : la zone britannique commence à l'est ; la Palestine, à l'ouest, n'en était pas.
const [XJOURDAIN] = pr([32, 35.6]);
// Le côté du trait : négatif au nord, positif au sud, en unités de carte.
const [VX, VY] = [KIRKOUK[0] - ACRE[0], KIRKOUK[1] - ACRE[1]];
const LONG = Math.hypot(VX, VY);
const cote = (x: number, y: number) => (VX * (y - ACRE[1]) - VY * (x - ACRE[0])) / LONG;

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
// 1 la Méditerranée, 2 le golfe, 3 Chypre ; 0 le continent.
const CARTE = aLaDemande(() => raster([
  [carte(MEDITERRANEE), 1],
  [carte(GOLFE), 2],
  [carte(CHYPRE), 3],
]));
const terre = (x: number, y: number) => CARTE().zone(x, y) === 0 || CARTE().zone(x, y) === 3;
// Damas au nord du trait, Bagdad et Amman au sud, Mossoul au nord : la carte le vérifie.
if (cote(...pr([33.51, 36.29])) >= 0 || cote(...pr([36.34, 43.13])) >= 0 || cote(...pr([33.31, 44.37])) <= 0 || cote(...pr([31.95, 35.93])) <= 0)
  throw new Error("sykespicotligne : une ville est du mauvais côté du trait");

const lisse = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
// La carte s'efface vers les bords du cadre.
const fondu = (x: number, y: number) => lisse(4, 22, x) * lisse(356, 336, x) * lisse(4, 18, y) * lisse(236, 222, y);

// Les zones se tiennent autour du trait, sans prétendre à leurs limites exactes : elles s'effacent en s'en éloignant.
const autour = (x: number, y: number) => lisse(100, 40, distSeg(x, y, ACRE, KIRKOUK));
// Les deux étiquettes, que les grains laissent libres.
const libre = (x: number, y: number) => !(x > 108 && x < 182 && y > 40 && y < 64) && !(x > 142 && x < 240 && y > 158 && y < 182);
/** Une zone d'influence : serrée le long du trait et des côtes, clairsemée dedans, qui s'efface en s'éloignant. */
function zone(P: Pinceau, dedans: (x: number, y: number) => boolean, c: Couleur, loin: (x: number, y: number) => number) {
  // Un liseré vide le long des côtes, pour qu'elles se lisent sous la couleur.
  P.semer((x, y) => terre(x, y) && CARTE().bord(x, y) > 1.6 && libre(x, y) && dedans(x, y), [4, 4, 356, 236], {
    d: 1.6,
    r: (x, y) => (distSeg(x, y, ACRE, KIRKOUK) < 3 ? 0.8 : 0.62),
    c,
    proba: (x, y) => Math.max(0.16, Math.exp(-distSeg(x, y, ACRE, KIRKOUK) / 3)) * loin(x, y) * autour(x, y) * fondu(x, y),
    t: (x, y) => 0.35 * Math.min(1, Math.abs(cote(x, y)) / 90),
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : les côtes, de la Méditerranée au golfe Persique.
  P.semer((x, y) => terre(x, y) && CARTE().bord(x, y) < 2.4, [4, 4, 356, 236], {
    d: 1.2,
    r: 0.85,
    c: "gris",
    proba: (x, y) => Math.exp(-CARTE().bord(x, y) / 1.4) * fondu(x, y),
  });
  // La mer, à peine : quelques grains pâles, serrés contre la côte.
  P.semer((x, y) => (CARTE().zone(x, y) === 1 || CARTE().zone(x, y) === 2) && CARTE().bord(x, y) > 1.5, [4, 4, 356, 236], {
    d: 2.6,
    r: 0.6,
    c: "pale",
    proba: (x, y) => (0.12 + 0.88 * Math.exp(-(CARTE().bord(x, y) - 1.5) / 5)) * fondu(x, y),
  });
  // La zone française, au nord : le Liban, la Syrie, jusqu'à Mossoul.
  P.etape("souffle");
  zone(P, (x, y) => cote(x, y) < -1.2, "bleu", (x) => lisse(36, 50, x));
  P.texte(140, 52, "France", { police: "sans", gras: true, taille: 16, c: "bleu" });
  // La zone britannique, au sud, du Jourdain à Bagdad et Bassora ; la Palestine reste en dehors.
  P.etape("souffle");
  zone(P, (x, y) => cote(x, y) > 1.2 && x > XJOURDAIN, "rouge", () => 1);
  P.texte(190, 170, "Royaume-Uni", { police: "sans", gras: true, taille: 16, c: "rouge" });
  // Le trait, droit, d'Acre à Kirkouk.
  P.etape("carillon");
  P.semer((x, y) => distSeg(x, y, ACRE, KIRKOUK) <= 1.3, [ACRE[0] - 2, KIRKOUK[1] - 2, KIRKOUK[0] + 2, ACRE[1] + 2], {
    d: 0.9,
    r: 0.75,
    c: "encre",
    t: (x) => (0.45 * (x - ACRE[0])) / VX,
  });
  for (const [x, y] of [ACRE, KIRKOUK]) P.bille(x, y, 3.4, "encre", x === ACRE[0] ? 0 : 0.45);
};

// Le trait se retrace sans fin, d'Acre à Kirkouk : une lueur le parcourt.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "encre") return [0, 0, 1, 1];
  const u = ACRE[0] + ((t * 70) % (VX + 80)) - 20;
  return [0, 0, 1 + 0.7 * Math.exp(-((p.x - u) ** 2) / 120), 1];
};
