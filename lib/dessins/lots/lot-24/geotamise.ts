/* ef70a9de-627e-4fde-84aa-e3dc08c8463a — Quelle capitale européenne est traversée par la Tamise ? → Londres. La Tamise tracée de mémoire, de sa source à son estuaire, ses quelque 340 km d'ouest en est ; des bateaux descendent de son port vers la mer, et Londres se pose sur le fleuve. */
import { distSeg, nuage, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "geotamise";

// Projection simple : x suit la longitude × cos(51,55°), y suit −latitude.
const COS = Math.cos((51.55 * Math.PI) / 180), ECH = 157;
const pr = ([lat, lon]: [number, number]): [number, number] => [22 + (lon + 2.1) * COS * ECH, 122 - (lat - 51.55) * ECH];

// Le cours, de la source (Thames Head) à l'embouchure (latitude, longitude).
const COURS: [number, number][] = [
  [51.694, -2.03], [51.645, -1.93], [51.641, -1.857], [51.693, -1.692], [51.71, -1.42], [51.78, -1.29], [51.746, -1.256],
  [51.668, -1.283], [51.64, -1.17], [51.6, -1.125], [51.522, -1.139], [51.486, -1.09], [51.465, -0.97], [51.475, -0.91],
  [51.537, -0.9], [51.55, -0.83], [51.567, -0.772], [51.56, -0.71], [51.522, -0.7], [51.484, -0.607], [51.433, -0.513],
  [51.388, -0.489], [51.403, -0.343], [51.41, -0.31], [51.43, -0.32], [51.46, -0.306], [51.48, -0.29], [51.488, -0.23],
  [51.467, -0.215], [51.48, -0.17], [51.5, -0.124], [51.505, -0.075], [51.507, -0.035], [51.485, -0.01], [51.5, 0.005],
  [51.495, 0.07], [51.48, 0.18], [51.465, 0.26], [51.445, 0.37], [51.46, 0.44], [51.49, 0.6], [51.49, 0.8], [51.5, 0.98],
];
const FLEUVE = COURS.map(pr);
// Les deux rives de l'estuaire, et la côte qui s'ouvre sur la mer du Nord.
const RIVE_NORD = ([[51.46, 0.36], [51.51, 0.55], [51.535, 0.71], [51.53, 0.81], [51.6, 0.95], [51.72, 1.02]] as [number, number][]).map(pr);
const RIVE_SUD = ([[51.44, 0.37], [51.47, 0.5], [51.455, 0.7], [51.445, 0.76], [51.42, 0.9], [51.36, 1.03], [51.37, 1.15]] as [number, number][]).map(pr);
const LONDRES = pr([51.5, -0.124]);
// Le fleuve s'élargit en estuaire, de Gravesend à la mer.
const [XGRAV] = pr([51.445, 0.37]);
const [XMER] = pr([51.5, 0.98]);
const largeur = (x: number) => 1.3 + 14 * Math.max(0, Math.min(1, (x - XGRAV) / (XMER - XGRAV))) ** 1.8;
// La distance au fleuve, par colonnes de 8 px : chaque colonne ne connaît que les segments qui passent près d'elle.
const MARGE = 16, COLONNE = 8;
const COLONNES: [number, number][][][] = Array.from({ length: Math.ceil(360 / COLONNE) + 1 }, () => []);
for (let k = 1; k < FLEUVE.length; k++) {
  const [a, b] = [FLEUVE[k - 1], FLEUVE[k]];
  const c0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - MARGE) / COLONNE));
  const c1 = Math.min(COLONNES.length - 1, Math.floor((Math.max(a[0], b[0]) + MARGE) / COLONNE));
  for (let c = c0; c <= c1; c++) COLONNES[c].push([a, b]);
}
const auFleuve = (x: number, y: number) => {
  let m = Infinity;
  for (const [a, b] of COLONNES[Math.floor(x / COLONNE)] ?? []) {
    if (y < Math.min(a[1], b[1]) - MARGE || y > Math.max(a[1], b[1]) + MARGE) continue;
    m = Math.min(m, distSeg(x, y, a, b));
  }
  return m;
};
// Trois bateaux, en aval du port : Greenwich, Erith, Gravesend.
const BATEAUX = ([[51.495, 0.07], [51.465, 0.26], [51.47, 0.5]] as [number, number][]).map(pr);

// Un bateau : une coque, un mât, une voile.
function bateau(P: Pinceau, x: number, y: number) {
  P.semer((px, py) => py >= y - 4 && py <= y && Math.abs(px - x) <= 9 - (py - (y - 4)) * 1.1, [x - 9, y - 4, x + 9, y], { d: 0.95, r: 0.65, c: "encre", t: () => 0 });
  P.ligne(x, y - 4, x, y - 18, { pas: 1.3, r: 0.6, c: "encre" });
  P.semer((px, py) => py >= y - 17 && py <= y - 6 && px > x + 1 && px - x < (py - (y - 17)) * 0.8, [x, y - 17, x + 9, y - 6], { d: 1, r: 0.6, c: "encre", t: () => 0.05 });
}

export const dessin: Dessin = (P) => {
  // Le décor : les rives de l'estuaire.
  for (const rive of [RIVE_NORD, RIVE_SUD]) P.trace(rive, { pas: 2.2, r: 0.7, c: "gris" });
  // Le fleuve, de la source à la mer.
  P.etape("souffle");
  P.semer((x, y) => x <= XMER && auFleuve(x, y) <= largeur(x), [18, 70, 342, 160], {
    d: 1.05,
    r: 0.72,
    c: "bleu",
    // L'estuaire s'éclaircit en s'ouvrant sur la mer.
    proba: (x, y) => (x < XGRAV ? 1 : 0.35 + 0.65 * Math.exp(-(largeur(x) - auFleuve(x, y)) / 2)),
    t: (x) => (0.4 * (x - 22)) / 320,
  });
  P.texte(104, 156, "340 km", { police: "sans", gras: true, taille: 15, c: "bleu" });
  // Les bateaux du port, qui descendent vers la mer.
  BATEAUX.forEach(([x, y]) => {
    P.etape("tic");
    bateau(P, x, y - 1.5);
  });
  // Londres, sur la Tamise.
  P.etape("carillon");
  nuage(P, LONDRES, "rose", 30);
  P.texte(LONDRES[0], LONDRES[1] + 44, "Londres", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// L'eau coule vers la mer ; les bateaux tanguent.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "bleu") {
    const u = p.x - (((t * 60) % 400) - 20);
    return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 300), 1];
  }
  if (p.c === "encre") {
    const k = BATEAUX.findIndex(([x]) => Math.abs(p.x - x) < 10);
    return [0, 1.1 * Math.sin(t * 2.2 + k * 2), 1, 1];
  }
  return [0, 0, 1, 1];
};
