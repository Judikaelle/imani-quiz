/* 79f7f41d-d22c-4a0b-b247-7b107e484929 — Quel fleuve, le deuxième plus long d'Europe, traverse ou longe dix pays, dont l'Allemagne, l'Autriche, la Slovaquie et la Hongrie ? → Le Danube. Le fleuve, tracé de mémoire d'après une trentaine de villes riveraines, file de la Forêt-Noire à son delta sur la mer Noire, et quatre capitales s'allument sur ses rives : Vienne, Bratislava, Budapest, Belgrade. */
import { dansPoly, distBord, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geodanube";
// Projection simple : x proportionnel à la longitude × cos(46°), y à −latitude.
const X = (lon: number) => 20 + (lon - 8.5) * 12;
const Y = (lat: number) => 62 + (49.1 - lat) * 17.27;
const proj = (pts: [number, number][]): [number, number][] => pts.map(([lon, lat]): [number, number] => [X(lon), Y(lat)]);
// Le cours, de Donaueschingen à Sulina (longitude, latitude).
const COURS = proj([
  [8.5, 47.95], [8.8, 47.98], [9.2, 48.09], [10.0, 48.4], [10.8, 48.72], [11.42, 48.76], [12.1, 49.02], [12.57, 48.88],
  [12.96, 48.83], [13.47, 48.57], [14.29, 48.31], [15.33, 48.23], [15.6, 48.41], [16.05, 48.33], [16.37, 48.21],
  [16.94, 48.15], [17.11, 48.14], [17.6, 47.8], [18.12, 47.75], [18.74, 47.8], [18.98, 47.8], [19.13, 47.75],
  [19.05, 47.5], [18.94, 46.97], [18.86, 46.62], [18.95, 46.18], [18.68, 45.99], [18.95, 45.55], [19.0, 45.35],
  [19.85, 45.25], [20.25, 45.13], [20.46, 44.82], [20.93, 44.67], [21.63, 44.65], [22.4, 44.72], [22.66, 44.63],
  [22.87, 43.99], [23.24, 43.83], [24.1, 43.7], [24.9, 43.7], [25.35, 43.62], [25.95, 43.85], [27.27, 44.12],
  [28.03, 44.34], [27.95, 44.69], [27.97, 45.27], [28.05, 45.43], [28.45, 45.3], [28.8, 45.18], [29.68, 45.15],
]);
// Les deux autres bras du delta, depuis Tulcea.
const BRAS = [proj([[28.8, 45.18], [29.2, 45.35], [29.72, 45.42]]), proj([[28.8, 45.18], [29.2, 45.0], [29.6, 44.88]])];
// La mer Noire, de la côte ukrainienne au Bosphore, coupée au bord du cadre.
const MER = proj([
  [30.75, 46.5], [31.5, 46.55], [32.3, 46.1], [33.0, 46.15], [33.7, 46.1], [33.0, 45.9], [32.5, 45.35], [33.35, 45.2],
  [33.5, 44.6], [34.2, 44.5], [34.4, 44.67], [34.95, 44.85], [35.4, 45.0], [37, 45.0], [37, 42.0], [35.15, 42.03],
  [33.75, 41.98], [33.0, 41.9], [31.8, 41.45], [31.4, 41.28], [29.6, 41.18], [29.05, 41.22], [27.95, 42.0], [27.47, 42.5],
  [27.95, 43.2], [28.47, 43.36], [28.6, 43.8], [28.66, 44.17], [29.6, 44.85], [29.7, 45.15], [29.75, 45.6], [30.3, 46.1],
]);
// Les quatre capitales, d'amont en aval.
const CAPITALES = proj([[16.37, 48.21], [17.11, 48.14], [19.05, 47.5], [20.46, 44.82]]);

/** Un trait de fleuve qui s'élargit vers l'aval. */
function fleuve(P: Parameters<Dessin>[0], pts: [number, number][], r0: number, r1: number, t0: number, t1: number) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  const n = Math.round(total / 1.5);
  let j = 1;
  for (let k = 0; k <= n; k++) {
    const d = (k * total) / n;
    while (j < pts.length - 1 && cum[j] < d) j++;
    const u = (d - cum[j - 1]) / (cum[j] - cum[j - 1] || 1);
    const [x, y] = [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * u, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * u];
    P.point(x, y, r0 + (r1 - r0) * (d / total), "bleu", t0 + (t1 - t0) * (d / total));
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : la côte de la mer Noire — les côtés du polygone qui ne sont pas des coupes du cadre (à l'est, au-delà de 36° E).
  MER.forEach((A, k) => {
    const B = MER[(k + 1) % MER.length];
    if (A[0] < X(36.9) && B[0] < X(36.9) && A[0] <= 340 && B[0] <= 340) P.ligne(A[0], A[1], B[0], B[1], { pas: 2.2, r: 0.6, c: "gris" });
  });
  // La mer Noire, où il finit.
  P.etape("souffle");
  P.semer((x, y) => dansPoly(x, y, MER) && x <= 340, [X(27.4), Y(46.7), 340, Y(41.1)], {
    d: 2.1,
    r: 0.6,
    c: "bleu",
    proba: (x, y) => 0.18 + 0.82 * Math.exp(-distBord(x, y, MER) / 2.5),
    t: (x) => (0.3 * (x - X(27.4))) / (340 - X(27.4)),
  });
  // Le fleuve, de la Forêt-Noire à la mer.
  P.etape("souffle");
  fleuve(P, COURS, 0.7, 1.5, 0, 0.5);
  for (const b of BRAS) fleuve(P, b, 1.2, 1.1, 0.5, 0.55);
  P.texte(X(12.3), Y(46.6), "2 850 km", { police: "sans", gras: true, taille: 15, c: "bleu" });
  // Les quatre capitales qu'il baigne, une à une.
  CAPITALES.forEach(([x, y], k) => {
    P.etape(k === 3 ? "carillon" : "goutte");
    P.disque(x, y, 3.8, { d: 0.95, r: 0.7, c: "rose", t0: 0, t1: 0.05 });
    P.cercle(x, y, 4, { pas: 1, r: 0.6, c: "rose" });
    if (k === 3) P.texte(x - 6, y + 30, "4 capitales", { police: "sans", gras: true, taille: 15, c: "rose" });
  });
};

// L'eau descend vers la mer ; les capitales s'allument tour à tour.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", vies.tour(CAPITALES, { v: 2, ampl: 1.6 })],
  [(p) => p.e === 2, vies.vague({ v: 70, ampl: 0.9, large: 120 })],
);
