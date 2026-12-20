/* 614045e6-2927-4aca-a111-a8f0c4eb5320 — Avec 507 451 km², quelle île canadienne est la plus grande du pays et la cinquième plus grande île du monde ? → Île de Baffin. L'île de Baffin et l'Espagne à la même échelle, l'île un peu plus vaste ; puis treize points, un par millier d'habitants, s'y posent un à un. */
import { aLaDemande, aplat, boite, dansPoly, distBord, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "baffinespagne";

type LonLat = [number, number];
// Les contours, de mémoire, en (longitude, latitude) : caps, baies et détroits.
const BAFFIN: LonLat[] = [
  [-89, 73.7], [-86, 73.8], [-85, 73.3], [-84.5, 72.4], [-83.5, 73.6], [-81, 73.7], [-80.5, 73.2], [-78, 72.8], [-76, 72.2], [-74, 71.6],
  [-71.5, 70.9], [-69, 70.4], [-67.5, 69.6], [-66.5, 68.6], [-64.5, 67.8], [-62.5, 67.2], [-61.4, 66.6], [-62.5, 66.1], [-63.6, 65.0],
  [-65.2, 65.5], [-67.5, 66.5], [-67, 65.6], [-65.5, 64.9], [-64.2, 64.2], [-64.5, 63.4], [-66, 63.2], [-68.5, 63.75], [-67, 62.9],
  [-65.2, 62.2], [-64.8, 61.9], [-66.5, 61.9], [-69.5, 62.5], [-72, 63.2], [-74.5, 64.2], [-76.5, 64.0], [-78, 64.4], [-77.5, 65.2],
  [-75, 65.4], [-73.3, 66.2], [-73, 67.2], [-74, 68.0], [-76, 69.1], [-78.5, 69.8], [-82, 69.9], [-84.2, 70.0], [-85.5, 70.5],
  [-88, 71.0], [-89.8, 72.0], [-90.2, 73.0],
];
const ESPAGNE: LonLat[] = [
  [-9.3, 42.9], [-9.2, 43.2], [-8.3, 43.5], [-7.7, 43.8], [-6, 43.6], [-4, 43.45], [-3, 43.4], [-1.8, 43.38], [-1.4, 43.0], [0, 42.7],
  [1.5, 42.45], [3.15, 42.45], [3.3, 42.3], [3.2, 41.9], [2.2, 41.4], [1, 41.05], [0.9, 40.7], [0.2, 40.1], [-0.3, 39.5], [-0.1, 38.9],
  [0.2, 38.75], [-0.5, 38.3], [-0.7, 37.6], [-1.3, 37.55], [-1.9, 36.95], [-2.2, 36.72], [-2.9, 36.75], [-4.4, 36.7], [-5.3, 36.2],
  [-5.6, 36.0], [-6.3, 36.5], [-6.4, 36.8], [-7.4, 37.2], [-7.45, 37.6], [-7.0, 38.0], [-7.3, 38.4], [-7.0, 39.0], [-7.5, 39.65],
  [-7.0, 39.7], [-6.9, 40.2], [-6.85, 41.0], [-6.2, 41.6], [-6.6, 41.95], [-8.1, 42.0], [-8.9, 41.9], [-8.8, 42.3], [-9.1, 42.6],
];
// Les Baléares : Majorque, Minorque, Ibiza.
const BALEARES: LonLat[][] = [
  [[2.35, 39.6], [2.75, 39.95], [3.2, 39.9], [3.45, 39.7], [3.25, 39.3], [2.75, 39.45]],
  [[3.8, 40.0], [4.3, 39.95], [4.3, 39.82], [3.85, 39.92]],
  [[1.2, 38.98], [1.55, 39.1], [1.6, 38.88], [1.35, 38.85]],
];
// Les superficies : Baffin selon la question ; l'Espagne dessinée sans les Canaries (environ 505 990 − 7 450 km²).
const KM2_BAFFIN = 507451, KM2_ESPAGNE = 498500;

// Projection simple, en km : x suit la longitude × cos de la latitude moyenne, y suit −latitude.
const enKm = (pts: LonLat[], lat: number): [number, number][] => pts.map(([lo, la]) => [lo * 111.32 * Math.cos((lat * Math.PI) / 180), -la * 110.6]);
const aire = (q: [number, number][]) => {
  let a = 0;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) a += q[j][0] * q[i][1] - q[i][0] * q[j][1];
  return Math.abs(a) / 2;
};
// Un dessin de mémoire n'a pas la bonne aire : chaque territoire est ramené à la sienne, à la même échelle (px par km).
const ECHELLE = 0.135;
function placer(pts: LonLat[], autres: LonLat[][], lat: number, km2: number, cx: number, cy: number) {
  const q = enKm(pts, lat);
  const k = ECHELLE * Math.sqrt(km2 / (aire(q) + autres.reduce((s, o) => s + aire(enKm(o, lat)), 0)));
  const [x0, y0, x1, y1] = boite(q, 0);
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const f = (p: [number, number]): [number, number] => [cx + (p[0] - mx) * k, cy + (p[1] - my) * k];
  return { contour: q.map(f), iles: autres.map((o) => enKm(o, lat).map(f)) };
}
const B = placer(BAFFIN, [], 68, KM2_BAFFIN, 98, 112).contour;
const E = placer(ESPAGNE, BALEARES, 40, KM2_ESPAGNE, 262, 126);
// Le rapport des aires dessinées suit celui des superficies : on le vérifie ici.
const RAPPORT = aire(B) / (aire(E.contour) + E.iles.reduce((s, o) => s + aire(o), 0));
if (Math.abs(RAPPORT / (KM2_BAFFIN / KM2_ESPAGNE) - 1) > 0.01) throw new Error(`baffinespagne : rapport des aires ${RAPPORT}`);

// Treize habitants, un point chacun, répartis dans l'île sans hasard : la suite de Halton (bases 2 et 3).
const halton = (k: number, b: number) => {
  let f = 1, r = 0;
  for (let i = k; i > 0; i = Math.floor(i / b)) {
    f /= b;
    r += f * (i % b);
  }
  return r;
};
const HABITANTS: [number, number][] = (() => {
  const [x0, y0, x1, y1] = boite(B, 0);
  const pts: [number, number][] = [];
  for (let k = 1; pts.length < 13 && k < 2000; k++) {
    const x = x0 + halton(k, 2) * (x1 - x0), y = y0 + halton(k, 3) * (y1 - y0);
    if (dansPoly(x, y, B) && distBord(x, y, B) > 5 && pts.every(([u, v]) => Math.hypot(u - x, v - y) > 20)) pts.push([x, y]);
  }
  return pts;
})();

/**
 * Un champ calculé une fois, au chargement, sur une grille de pas `pas` — ici la distance signée au bord
 * (positive dedans) —, puis lu par interpolation bilinéaire : semer l'interroge des centaines de milliers de fois.
 */
function champ(f: (x: number, y: number) => number, [x0, y0, x1, y1]: readonly number[], pas = 1) {
  const w = Math.ceil((x1 - x0) / pas) + 2, h = Math.ceil((y1 - y0) / pas) + 2;
  const v = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) v[j * w + i] = f(x0 + i * pas, y0 + j * pas);
  return (x: number, y: number) => {
    // Hors de la grille, on lit son bord : pas d'extrapolation.
    const u = Math.min(w - 1, Math.max(0, (x - x0) / pas)), s = Math.min(h - 1, Math.max(0, (y - y0) / pas));
    const i = Math.min(w - 2, Math.floor(u)), j = Math.min(h - 2, Math.floor(s));
    const a = u - i, b = s - j, k = j * w + i;
    return (v[k] * (1 - a) + v[k + 1] * a) * (1 - b) + (v[k + w] * (1 - a) + v[k + w + 1] * a) * b;
  };
}
// La distance signée au bord de Baffin et de l'Espagne, une fois pour toutes.
const signee = (pts: [number, number][]) => champ((x, y) => (dansPoly(x, y, pts) ? 1 : -1) * distBord(x, y, pts), boite(pts, 4));
const SB = aLaDemande(() => signee(B)), SE = aLaDemande(() => signee(E.contour));
/** Un aplat lu dans son champ : grains serrés au bord, clairsemés dedans. */
const aplatRapide = (P: Parameters<Dessin>[0], pts: [number, number][], sd: (x: number, y: number) => number, c: "encre" | "gris", t?: (x: number, y: number) => number) =>
  P.semer((x, y) => sd(x, y) > 0, boite(pts), { d: 1.4, r: 0.75, c, proba: (x, y) => 0.1 + 0.9 * Math.exp(-Math.abs(sd(x, y)) / 2.6), ...(t ? { t } : {}) });

export const dessin: Dessin = (P) => {
  // L'île de Baffin.
  P.etape("souffle");
  aplatRapide(P, B, SB(), "encre", (_x, y) => (0.3 * (y - 40)) / 160);
  // L'Espagne, à la même échelle.
  P.etape("souffle");
  aplatRapide(P, E.contour, SE(), "gris");
  for (const ile of E.iles) aplat(P, ile, "gris", { d: 1.1, fond: 0.6, bord: 2 });
  P.texte(262, 200, "Espagne", { police: "sans", gras: true, taille: 15, c: "gris" });
  // Treize mille habitants : treize points, un par millier.
  HABITANTS.forEach(([x, y], k) => {
    P.etape(k === 12 ? "carillon" : "tic");
    P.disque(x, y, 3.4, { d: 0.95, r: 0.75, c: "rose", t0: 0, t1: 0.05 });
    if (k === 12) P.texte(98, 214, "13 000 habitants", { police: "sans", gras: true, taille: 15, c: "rose" });
  });
};

// Les treize habitants s'allument tour à tour.
export const vie: Vie = vies.tour(HABITANTS, { filtre: (p) => p.c === "rose", v: 2.5, ampl: 1.5 });
