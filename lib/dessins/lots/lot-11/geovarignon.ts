/* b347d415-e778-4856-bfd4-42438abd9861 — Quel théorème de géométrie énonce que les milieux des côtés d'un quadrilatère quelconque (même non convexe) forment toujours un parallélogramme ? → Le théorème de Varignon. Un quadrilatère creusé, non convexe ; ses quatre milieux tombent un à un, et les relier donne un parallélogramme rose — qui le reste quand le sommet creux bouge. */
import { dansPoly, distSeg, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geovarignon";

// Le quadrilatère : D rentre vers l'intérieur, l'angle en D est rentrant.
const A: [number, number] = [52, 196], B: [number, number] = [306, 206], C: [number, number] = [262, 30], D: [number, number] = [172, 142];
const QUAD = [A, B, C, D];
const mil = (p: [number, number], q: [number, number]): [number, number] => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
const MILIEUX = QUAD.map((p, k) => mil(p, QUAD[(k + 1) % 4]));

// Un chevron (ou deux) au milieu d'un côté : la marque des côtés parallèles.
const chevrons = (P: Parameters<Dessin>[0], p: [number, number], q: [number, number], n: number) => {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [ux, uy] = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
  const [m0, m1] = mil(p, q);
  for (let j = 0; j < n; j++) {
    const [cx, cy] = [m0 + ux * (j - (n - 1) / 2) * 5, m1 + uy * (j - (n - 1) / 2) * 5];
    for (const s of [-1, 1]) P.ligne(cx + ux * 2.5, cy + uy * 2.5, cx - ux * 2.5 + s * -uy * 4, cy - uy * 2.5 + s * ux * 4, { pas: 1.1, r: 0.6, c: "rose", t0: 0.3, t1: 0.35 });
  }
};

export const dessin: Dessin = (P) => {
  // Le décor : les quatre sommets, à peine marqués.
  for (const [x, y] of QUAD) P.disque(x, y, 3, { d: 1.2, r: 0.55, c: "pale" });
  // Le quadrilatère, d'un trait.
  P.etape("souffle");
  P.trace(QUAD, { ferme: true, pas: 2.2, r: 0.95, c: "encre", t0: 0, t1: 0.35 });
  // Ses quatre milieux, un par un.
  MILIEUX.forEach(([x, y]) => {
    P.etape("tic");
    P.disque(x, y, 4.6, { d: 1, r: 0.75, c: "encre", t0: 0, t1: 0.05 });
  });
  // Les relier : un parallélogramme, quel que soit le quadrilatère.
  P.etape("carillon");
  P.trace(MILIEUX, { ferme: true, pas: 1.9, r: 1, c: "rose", t0: 0, t1: 0.3 });
  P.semer((x, y) => dansPoly(x, y, MILIEUX), [115, 85, 285, 202], { d: 4.2, r: 0.55, c: "rose", t0: 0.25, t1: 0.4, proba: () => 0.55 });
  chevrons(P, MILIEUX[0], MILIEUX[1], 1);
  chevrons(P, MILIEUX[3], MILIEUX[2], 1);
  chevrons(P, MILIEUX[1], MILIEUX[2], 2);
  chevrons(P, MILIEUX[0], MILIEUX[3], 2);
};

// Le sommet creux se promène : le quadrilatère se déforme, ses milieux suivent,
// et la figure rose reste un parallélogramme. Un point noir suit D d'autant
// qu'il en est proche le long de son côté (1 en D, ½ au milieu, 0 au sommet
// d'en face) ; un point rose, de la moitié de sa part b vers le côté qui suit D.
const COTES: [number, number][][] = [
  [A, B], [B, C], [C, D], [D, A],
];
const [M0, M1, , M3] = MILIEUX;
const [ax, ay, bx, by] = [M1[0] - M0[0], M1[1] - M0[1], M3[0] - M0[0], M3[1] - M0[1]];
const DET = ax * by - ay * bx;
const poids = (x: number, y: number, rose: boolean): number => {
  if (rose) return (0.5 * (ax * (y - M0[1]) - ay * (x - M0[0]))) / DET;
  let k = 0, m = Infinity;
  COTES.forEach(([p, q], j) => {
    const d = distSeg(x, y, p, q);
    if (d < m) { m = d; k = j; }
  });
  const [p, q] = COTES[k];
  const s = Math.max(0, Math.min(1, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2)));
  // C→D (k 2) monte vers D, D→A (k 3) en descend.
  return k === 2 ? s : k === 3 ? 1 - s : 0;
};
export const vie: Vie = (p, _i, t) => {
  const w = poids(p.x, p.y, p.c === "rose");
  return [w * 16 * Math.sin(t * 0.9), w * 12 * Math.sin(t * 0.6 + 1), 1, 1];
};
