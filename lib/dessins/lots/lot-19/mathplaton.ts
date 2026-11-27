/* 05ab3756-2966-4171-8738-4b6ecd348079 — Comment appelle-t-on une figure géométrique à trois dimensions dont toutes les faces sont des polygones plans ? → Un polyèdre. Les cinq solides de Platon, un par un — tétraèdre, cube, octaèdre, dodécaèdre, icosaèdre —, faces plates ombrées et arêtes cachées en pâle ; le « 5 » au carillon. */
import { dansPoly, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "mathplaton";

type V3 = [number, number, number];
const PHI = (1 + Math.sqrt(5)) / 2;
const sous = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scal = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vect = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norme = (a: V3) => Math.sqrt(scal(a, a));
/** Les permutations circulaires de (x, y, z), tous signes compris. */
const cycles = (x: number, y: number, z: number): V3[] => {
  const out: V3[] = [];
  for (const sx of x ? [1, -1] : [1]) for (const sy of y ? [1, -1] : [1]) for (const sz of z ? [1, -1] : [1]) {
    const [a, b, c] = [sx * x, sy * y, sz * z];
    out.push([a, b, c], [b, c, a], [c, a, b]);
  }
  return out;
};
const SOMMETS: V3[][] = [
  // Le tétraèdre, posé sur une face, la pointe en haut.
  [[0, 1, 0], ...[0, 1, 2].map((k): V3 => [Math.sqrt(8 / 9) * Math.cos((2 * Math.PI * k) / 3 + 1.85), -1 / 3, Math.sqrt(8 / 9) * Math.sin((2 * Math.PI * k) / 3 + 1.85)])],
  [...cycles(1, 1, 1).filter((_, k) => k % 3 === 0)],
  cycles(1, 0, 0),
  [...cycles(1, 1, 1).filter((_, k) => k % 3 === 0), ...cycles(0, 1 / PHI, PHI)],
  cycles(0, 1, PHI),
];
// Chaque solide tourné pour montrer ses faces : (autour de y, puis autour de x).
const VUES: [number, number][] = [[0, 0.3], [0.55, 0.42], [0.35, 0.5], [0.3, 0.35], [0.25, 0.3]];
const XS = [44, 112, 180, 248, 316], YC = 100, R = 28;
const LUMIERE: V3 = (() => { const l: V3 = [-0.6, 0.65, 0.5]; const n = norme(l); return [l[0] / n, l[1] / n, l[2] / n]; })();

/** Un solide convexe : ses arêtes (les paires les plus proches) et ses faces (les plans qui laissent tous les sommets d'un côté). */
function solide(brut: V3[], [ay, ax]: [number, number]) {
  const m = Math.max(...brut.map(norme));
  const V = brut.map((v): V3 => {
    const [x, y, z] = [v[0] / m, v[1] / m, v[2] / m];
    const [x1, z1] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)];
    return [x1, y * Math.cos(ax) - z1 * Math.sin(ax), y * Math.sin(ax) + z1 * Math.cos(ax)];
  });
  let d0 = Infinity;
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) d0 = Math.min(d0, norme(sous(V[i], V[j])));
  const aretes: [number, number][] = [];
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (norme(sous(V[i], V[j])) < d0 * 1.01) aretes.push([i, j]);
  const faces: { n: V3; s: number[] }[] = [];
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) for (let k = j + 1; k < V.length; k++) {
    let n = vect(sous(V[j], V[i]), sous(V[k], V[i]));
    if (norme(n) < 1e-6) continue;
    n = [n[0] / norme(n), n[1] / norme(n), n[2] / norme(n)];
    if (scal(n, V[i]) < 0) n = [-n[0], -n[1], -n[2]];
    const d = scal(n, V[i]);
    if (V.some((v) => scal(n, v) > d + 1e-6)) continue;
    if (faces.some((f) => norme(sous(f.n, n)) < 1e-4)) continue;
    faces.push({ n, s: V.map((v, q) => (Math.abs(scal(n, v) - d) < 1e-6 ? q : -1)).filter((q) => q >= 0) });
  }
  return { V, aretes, faces };
}

function dessinerSolide(P: Pinceau, k: number) {
  const { V, aretes, faces } = solide(SOMMETS[k], VUES[k]);
  const ecran = (v: V3): [number, number] => [XS[k] + R * v[0], YC - R * v[1]];
  // Les faces tournées vers nous : un semis plus serré à l'ombre.
  for (const f of faces) {
    if (f.n[2] <= 0) continue;
    const pts = f.s.map((q) => ecran(V[q]));
    const [cx, cy] = [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
    pts.sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
    const ombre = 1 - Math.max(0, scal(f.n, LUMIERE));
    P.semer((x, y) => dansPoly(x, y, pts), [cx - R, cy - R, cx + R, cy + R], { d: 1.5, r: 0.5 + 0.25 * ombre, c: "bleu", proba: () => 0.04 + 0.5 * ombre * ombre, t0: 0.05, t1: 0.2 });
  }
  // Les arêtes : en encre si une face visible les borde, en pâle derrière.
  for (const [i, j] of aretes) {
    const vue = faces.some((f) => f.n[2] > 1e-6 && f.s.includes(i) && f.s.includes(j));
    const [a, b] = [ecran(V[i]), ecran(V[j])];
    P.ligne(a[0], a[1], b[0], b[1], vue ? { pas: 1.6, r: 0.8, c: "encre", t0: 0, t1: 0.15 } : { pas: 3, r: 0.5, c: "pale", t0: 0, t1: 0.15 });
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : le plan où ils sont posés.
  P.ligne(16, 150, 344, 150, { pas: 3.4, r: 0.6, c: "pale" });
  for (let k = 0; k < 5; k++) {
    P.etape(k === 4 ? "carillon" : "goutte");
    dessinerSolide(P, k);
    P.point(XS[k], 166, 1.6, k === 4 ? "rose" : "gris");
  }
  P.texte(180, 202, "5", { police: "titre", taille: 40, c: "rose" });
};

// Chaque solide pivote doucement sur lui-même, l'un après l'autre.
export const vie: Vie = (p, _i, t) => {
  const k = p.e - 1;
  if (k < 0 || k > 4 || p.y > 150) return [0, 0, 1, 1];
  const a = 0.14 * Math.sin(t * 0.9 - k * 0.9);
  const [dx, dy] = [p.x - XS[k], p.y - YC];
  return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
};
