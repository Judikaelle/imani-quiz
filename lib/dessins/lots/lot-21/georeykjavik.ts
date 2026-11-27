/* cb1a64c5-9fb8-4db4-864f-2a2dddc44a2b — Quelle est la capitale d'État souverain la plus septentrionale du monde ? → Reykjavik. L'Atlantique Nord : Oslo et Helsinki bien plus au sud, Reykjavik sur son parallèle, que seule Nuuk — capitale du Groenland, qui n'est pas un État — partage à quelques kilomètres près. */
import { distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "georeykjavik";

// Projection simple : x suit la longitude × cos 63°, y suit −latitude ; 8 unités par degré de latitude.
const K = 8, COS = Math.cos((63 * Math.PI) / 180);
const pr = (lat: number, lon: number): [number, number] => [22 + (lon + 54.5) * K * COS, 140 - (lat - 66) * K];
const carte = (pts: [number, number][]) => pts.map(([lat, lon]) => pr(lat, lon));

// Les contours, de mémoire, en (latitude, longitude).
const GROENLAND = carte([
  [80, -64], [78.5, -62], [76.5, -61], [75.5, -58.5], [74.5, -57], [73.5, -56.3], [72.8, -56.2], [71.6, -55.4], [70.6, -54], [70, -54.8],
  [69.5, -54.2], [69.25, -51.2], [68.8, -51.3], [68.6, -53], [67.9, -53.6], [66.95, -53.7], [66, -53.4], [65.4, -52.5], [64.7, -52.2],
  [64.18, -51.75], [63.5, -51.3], [62.8, -50.4], [62, -49.7], [61.2, -48.6], [60.7, -47.6], [60.3, -46], [59.9, -44.8], [59.77, -43.9],
  [60.1, -43.1], [60.8, -42.7], [61.8, -42.3], [62.8, -41.6], [63.6, -40.9], [64.5, -40.3], [65, -39.6], [65.6, -37.6], [66.1, -35.8],
  [66.6, -34.2], [67.6, -32.6], [68.2, -31], [68.5, -28.8], [69, -25.8], [69.6, -24.3], [70.1, -22.5], [70.5, -21.7], [71.3, -21.8],
  [72.3, -22], [73.5, -21.3], [74.5, -19.5], [75.7, -18.6], [77, -18.5], [78.5, -19.5], [81, -22], [82, -40],
]);
const ISLANDE = carte([
  [63.82, -22.7], [64.0, -22.65], [64.15, -21.95], [64.32, -22.1], [64.55, -22.3], [64.75, -23.4], [64.85, -24.05], [64.95, -23.4],
  [65.15, -22.6], [65.45, -24.0], [65.5, -24.5], [65.9, -23.9], [66.4, -23.0], [66.45, -22.4], [65.8, -21.0], [66.1, -20.4],
  [65.85, -19.6], [66.15, -18.9], [65.75, -18.1], [66.15, -17.6], [66.53, -16.0], [66.38, -14.55], [65.6, -13.6], [65.0, -13.5],
  [64.6, -14.3], [64.25, -15.2], [63.8, -16.6], [63.4, -18.2], [63.4, -19.13], [63.8, -20.5], [63.85, -21.4],
]);
// La Scandinavie et la Finlande, d'un seul tenant par le golfe de Botnie, jusqu'au bord de la carte.
const NORD = carte([
  [57.98, 7.05], [58.5, 5.6], [59, 5.55], [59.6, 5.3], [60.4, 5], [61.2, 4.9], [62.2, 5.1], [62.8, 6.6], [63.4, 8.2], [63.8, 9.8],
  [64.5, 10.7], [65.4, 12], [66.3, 13], [67.3, 14.3], [68.1, 13.6], [68.4, 15.6], [69, 16.4], [69.65, 18.9], [70.05, 20.8], [70.4, 22.8],
  [71, 24.6], [71.18, 25.8], [70.95, 27.8], [70.5, 30.2], [69.8, 30.9], [69.3, 32.5], [69.15, 35], [54.5, 35],
  [54.5, 21.2], [56.5, 21], [57.4, 21.6], [57.75, 22.6], [57.1, 23.3], [56.97, 24.1], [57.6, 24.4], [58.38, 24.5], [58.9, 23.4], [59.35, 24], [59.48, 24.75], [59.5, 26.5], [59.45, 28.05], [59.9, 30.2], [60.15, 29.2],
  [60.7, 28.7], [60.5, 27.6], [60.45, 26.9], [60.15, 24.94], [59.95, 23.6], [59.82, 22.95], [60.4, 22], [60.9, 21.4], [61.5, 21.5],
  [62.4, 21.2], [63.1, 21.5], [63.85, 23.1], [64.6, 24.4], [65, 25.4], [65.8, 24.2], [65.6, 22.1], [64.75, 21.2], [63.8, 20.3],
  [63.2, 18.7], [62.4, 17.4], [61.6, 17.2], [60.7, 17.2], [60.4, 18.4], [59.9, 19], [59.35, 18.6], [58.7, 17.2], [57.7, 16.6],
  [56.7, 16.4], [56.15, 15.6], [55.45, 14.2], [55.35, 13.3], [55.6, 12.95], [56.1, 12.6], [56.7, 12.8], [57.7, 11.85], [58.4, 11.3],
  [58.95, 11.15], [59.2, 10.98], [59.6, 10.85], [59.91, 10.85], [59.93, 10.62], [59.75, 10.45], [59.4, 10.42], [59.05, 10.05], [58.15, 8],
]);
// Les capitales.
const OSLO = pr(59.91, 10.75), HELSINKI = pr(60.17, 24.94), NUUK = pr(64.18, -51.72), REYKJAVIK = pr(64.15, -21.94);
// Le parallèle de Reykjavik.
const Y64 = REYKJAVIK[1];

// La carte s'efface vers ses bords : seule la région utile se dessine.
const lisse = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const fondu = (x: number, y: number) => lisse(8, 24, x) * lisse(344, 328, x) * lisse(10, 32, y) * lisse(228, 206, y);

/** Le dedans d'un polygone, en grille de demi-unités, rempli une fois par lignes de balayage : `dedans` n'a plus qu'à lire une case. */
function masque(pts: [number, number][]) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(360, Math.ceil(Math.max(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(240, Math.ceil(Math.max(...ys)));
  const R = 2, w = (x1 - x0) * R, h = (y1 - y0) * R;
  const grille = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) {
    const y = y0 + (j + 0.5) / R;
    const coupes: number[] = [];
    for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
      const [xi, yi] = pts[i], [xk, yk] = pts[k];
      if (yi > y !== yk > y) coupes.push(xi + ((y - yi) * (xk - xi)) / (yk - yi));
    }
    coupes.sort((a, b) => a - b);
    for (let c = 0; c + 1 < coupes.length; c += 2) {
      const a = Math.max(0, Math.ceil((coupes[c] - x0) * R - 0.5)), b = Math.min(w - 1, Math.floor((coupes[c + 1] - x0) * R - 0.5));
      if (a <= b) grille.fill(1, j * w + a, j * w + b + 1);
    }
  }
  const dans = (x: number, y: number) => {
    const i = Math.floor((x - x0) * R), j = Math.floor((y - y0) * R);
    return i >= 0 && j >= 0 && i < w && j < h && grille[j * w + i] === 1;
  };
  return { dans, boite: [x0, y0, x1, y1] as [number, number, number, number] };
}

/** Une terre : un bord serré, un dedans clairsemé, effacée vers les bords de la carte. */
function terre(P: Pinceau, pts: [number, number][], bord: "gris" | "encre", dedans: "pale" | "gris", fond: number) {
  const m = masque(pts);
  // La distance au bord, une seule fois par point : proba, r et c la demandent tour à tour.
  let lx = NaN, ly = NaN, pres = false;
  const auBord = (x: number, y: number) => {
    if (x !== lx || y !== ly) [lx, ly, pres] = [x, y, distBord(x, y, pts) < 1.6];
    return pres;
  };
  P.semer(m.dans, m.boite, {
    d: 1.5,
    r: (x, y) => (auBord(x, y) ? 0.75 : 0.6),
    c: (x, y) => (auBord(x, y) ? bord : dedans),
    proba: (x, y) => (auBord(x, y) ? 1 : fond) * fondu(x, y),
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : le Groenland et la Scandinavie.
  terre(P, GROENLAND, "gris", "pale", 0.22);
  terre(P, NORD, "gris", "pale", 0.22);
  // L'Islande.
  P.etape("souffle");
  terre(P, ISLANDE, "encre", "gris", 0.45);
  // Oslo et Helsinki, bien plus au sud.
  P.etape("goutte");
  for (const [x, y] of [OSLO, HELSINKI]) P.bille(x, y, 3.8, "encre", 0);
  // Nuuk : sur le même parallèle, mais le Groenland n'est pas un État souverain.
  P.etape("goutte");
  P.cercle(NUUK[0], NUUK[1], 3.6, { pas: 1.1, r: 0.8, c: "gris" });
  P.texte(NUUK[0] + 8, NUUK[1] + 14, "Nuuk", { aligne: "left", police: "sans", gras: true, taille: 13, c: "gris" });
  // Reykjavik, et son parallèle : aucune autre capitale au-dessus.
  P.etape("carillon");
  for (let x = 14; x <= 346; x += 3.2) if (Math.abs(x - REYKJAVIK[0]) > 6 && Math.abs(x - NUUK[0]) > 6) P.point(x, Y64, 0.85, "rose", (0.35 * Math.abs(x - REYKJAVIK[0])) / 200);
  P.bille(REYKJAVIK[0], REYKJAVIK[1], 4.2, "rose", 0);
  P.texte(REYKJAVIK[0], REYKJAVIK[1] + 20, "Reykjavik", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Reykjavik bat doucement ; une lueur file le long de son parallèle.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  if (Math.hypot(p.x - REYKJAVIK[0], p.y - REYKJAVIK[1]) < 6) return [0, 0, 1 + 0.18 * Math.max(0, Math.sin(t * 2.4)), 1];
  const u = p.x - ((t * 90) % 420) + 30;
  return [0, 0, 1 + 0.8 * Math.exp(-(u * u) / 300), 1];
};
