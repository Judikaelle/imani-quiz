/* df2df1fb-9ccd-4d30-a823-2936f03e6fc9 — Quel pays d'Asie centrale, le plus vaste sans accès à la mer, est riche en ressources naturelles comme l'uranium et le pétrole ? → Le Kazakhstan. La Caspienne, une mer que la terre ferme de tous côtés, puis le Kazakhstan qui la borde : il touche une mer, et reste pourtant sans issue vers l'océan. */
import { boite, distBord, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { OptionsDeSemis, Pinceau } from "@/lib/dessins/planche";
export const nom = "geokazakhstan";

type Poly = [number, number][];
/** Le dedans d'un polygone, précalculé par rangées de 0,25 unité : quelques comparaisons par essai, au lieu d'un tour du polygone. */
function dedansDe(pts: Poly): (x: number, y: number) => boolean {
  const PAS = 0.25;
  const [x0, y0, x1, y1] = boite(pts, 0);
  const rangees: number[][] = [];
  for (let y = y0; y <= y1 + PAS; y += PAS) {
    const xs: number[] = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if (yi > y !== yj > y) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
    }
    rangees.push(xs.sort((a, b) => a - b));
  }
  return (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    let dans = false;
    for (const v of rangees[Math.round((y - y0) / PAS)]) {
      if (x < v) break;
      dans = !dans;
    }
    return dans;
  };
}
/** L'aplat des pinceaux (bord serré, dedans clairsemé), avec ce dedans précalculé. */
function aplatRapide(P: Pinceau, pts: Poly, c: OptionsDeSemis["c"], o: OptionsDeSemis & { fond?: number; bord?: number } = {}) {
  const fond = o.fond ?? 0.3, bord = o.bord ?? 4;
  P.semer(dedansDe(pts), boite(pts), { d: 1.7, r: 0.7, c, proba: (x, y) => fond + (1 - fond) * Math.exp(-distBord(x, y, pts) / bord), ...o });
}

// Projection simple : x ∝ longitude × cos(46°), y ∝ −latitude.
const K = 10.6, COS = Math.cos((46 * Math.PI) / 180);
const pr = ([lon, lat]: [number, number]): [number, number] => [24 + (lon - 46.5) * COS * K, 12 + (55.5 - lat) * K];

// La côte kazakhe de la Caspienne, du Turkménistan au delta de la Volga (longitude, latitude).
const COTE_KZ: [number, number][] = [
  [52.5, 41.9], [52.0, 43.0], [51.2, 43.65], [50.3, 44.5], [50.9, 44.9], [51.3, 45.4], [52.8, 45.3], [53.2, 45.8],
  [53.0, 46.5], [51.9, 47.0], [50.5, 46.8], [49.0, 46.4],
];
// Les frontières terrestres, de mémoire, du delta de la Volga au Turkménistan, dans le sens des aiguilles d'une montre.
const TERRE_KZ: [number, number][] = [
  [48.0, 47.1], [46.6, 48.4], [46.6, 49.3], [47.4, 50.3], [48.4, 50.6], [48.7, 51.4], [50.3, 51.7], [52.3, 51.8],
  [54.3, 51.2], [55.6, 50.6], [57.5, 50.9], [58.6, 50.8], [61.4, 50.8], [61.0, 53.0], [61.6, 54.0], [63.0, 54.4],
  [65.2, 54.6], [67.5, 54.9], [69.2, 55.4], [70.8, 55.2], [71.5, 54.6], [73.4, 53.9], [74.0, 53.6], [76.5, 54.3],
  [77.9, 53.3], [79.0, 52.8], [80.0, 51.5], [81.5, 51.0], [82.8, 50.9], [83.9, 50.8], [85.0, 50.2], [86.0, 49.6],
  [87.3, 49.1], [86.0, 48.5], [85.6, 47.2], [83.0, 47.2], [82.3, 45.6], [80.6, 45.1], [80.4, 44.2], [80.2, 42.2],
  [79.0, 42.8], [77.0, 42.9], [74.6, 43.2], [73.5, 43.0], [72.8, 42.6], [71.5, 42.5], [70.9, 42.25], [70.0, 41.5],
  [69.0, 41.3], [68.6, 40.6], [68.0, 40.7], [67.0, 41.4], [65.6, 42.8], [64.0, 43.6], [62.0, 43.5], [61.0, 44.3],
  [59.5, 45.0], [58.6, 45.6], [56.0, 45.0], [56.0, 41.3],
];
const KAZAKHSTAN = [...TERRE_KZ, ...COTE_KZ].map(pr);
// Toute la Caspienne, fermée : la côte kazakhe, puis le Turkménistan, l'Iran, l'Azerbaïdjan et la Russie.
const CASPIENNE = (
  [
    ...[...COTE_KZ].reverse(),
    [53.0, 41.0], [52.9, 40.2], [53.1, 39.4], [53.6, 38.6], [53.9, 37.5], [53.9, 36.9], [52.5, 36.7], [51.5, 36.75],
    [50.3, 37.1], [49.5, 37.45], [48.9, 38.2], [48.9, 38.8], [49.3, 39.4], [49.5, 40.0], [50.3, 40.35], [49.6, 40.6],
    [49.0, 41.2], [48.5, 41.8], [47.7, 42.6], [47.5, 43.0], [47.6, 43.7], [47.1, 44.3], [46.8, 44.8], [47.0, 45.3],
    [47.5, 45.6], [48.3, 45.9],
  ] as [number, number][]
).map(pr);
const CENTRE_KZ = pr([67, 48]);

export const dessin: Dessin = (P) => {
  // Une mer : la Caspienne.
  P.etape("souffle");
  aplatRapide(P, CASPIENNE, "bleu", { d: 1.6, r: 0.7, fond: 0.4, bord: 3 });
  // La terre la ferme de tous côtés : sa côte se referme sur elle.
  P.etape("goutte");
  P.trace(CASPIENNE, { ferme: true, pas: 1.7, r: 0.85, c: "encre", t0: 0, t1: 0.35 });
  P.texte(pr([50.5, 36.5])[0], 226, "Caspienne", { police: "sans", gras: true, taille: 13, c: "bleu" });
  // La réponse : le Kazakhstan, qui la borde sans jamais atteindre l'océan.
  P.etape("carillon");
  aplatRapide(P, KAZAKHSTAN, "rose", { d: 1.9, r: 0.65, fond: 0.12, bord: 2.2 });
  P.trace(KAZAKHSTAN, { ferme: true, pas: 1.8, r: 0.8, c: "rose", t0: 0, t1: 0.3 });
  P.texte(CENTRE_KZ[0], CENTRE_KZ[1], "Kazakhstan", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// L'eau de la Caspienne remue sans pouvoir sortir ; une lueur fait le tour du Kazakhstan.
export const vie: Vie = vies.selon(
  [(p) => p.c === "bleu", vies.flotte({ ampl: 0.8, v: 1.6, onde: 0.08 })],
  [(p) => p.c === "rose", vies.lueur(CENTRE_KZ[0], CENTRE_KZ[1], { v: 0.18, ampl: 0.6 })],
);
