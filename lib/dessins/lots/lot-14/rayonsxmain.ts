/* f99b48bd-831d-435b-8326-5260893ea9e0 — Que montre la célèbre radiographie prise le 22 décembre 1895 par le découvreur des rayons X ? → La main de son épouse, bague au doigt. Sur la plaque, une main gauche dont la chair n'est qu'un voile : ses os ressortent, doigt après doigt, puis l'anneau qu'elle porte au doigt. */
import { distSeg, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "rayonsxmain";

type Pt2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const pas = ([x, y]: Pt2, l: number, a: number): Pt2 => [x + l * Math.sin(rad(a)), y - l * Math.cos(rad(a))];
/** Un doigt : la base de son métacarpien, son articulation, son angle, ses phalanges, la largeur de sa chair. */
interface Doigt { base: Pt2; mcp: Pt2; a: number; ph: number[]; chair: number }
// Une main gauche vue de dos : de l'auriculaire, à gauche, au pouce, à droite.
const DOIGTS: Doigt[] = [
  { base: [158, 184], mcp: [141, 136], a: -14, ph: [22, 14, 12], chair: 8 },
  { base: [167, 182], mcp: [160, 126], a: -5, ph: [28, 18, 14], chair: 9 },
  { base: [178, 182], mcp: [181, 123], a: 2, ph: [30, 20, 14], chair: 9.2 },
  { base: [189, 184], mcp: [202, 128], a: 9, ph: [27, 17, 13], chair: 9 },
  { base: [199, 192], mcp: [218, 165], a: 36, ph: [24, 18], chair: 9.5 },
];
/** Les articulations d'un doigt, de la base du métacarpien au bout. */
const os = (d: Doigt): Pt2[] => {
  const pts: Pt2[] = [d.base, d.mcp];
  d.ph.forEach((l, k) => pts.push(pas(pts[pts.length - 1], l, d.a - (d.ph.length === 2 ? 6 * k : 0))));
  return pts;
};
const ARTICULATIONS = DOIGTS.map(os);
const dansSegs = (x: number, y: number, pts: Pt2[], w: number) => pts.slice(1).some((b, k) => distSeg(x, y, pts[k], b) <= w);
const PAUME: Pt2[] = [[132, 142], [150, 122], [214, 124], [224, 150], [222, 174], [206, 202], [206, 236], [152, 236], [154, 202], [138, 174]];
const dansPaume = (x: number, y: number) => {
  let d = false;
  for (let i = 0, j = PAUME.length - 1; i < PAUME.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [PAUME[i], PAUME[j]];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
};
const dansChair = (x: number, y: number) => dansPaume(x, y) || DOIGTS.some((d, k) => dansSegs(x, y, ARTICULATIONS[k].slice(1), d.chair) || (k === 4 && dansSegs(x, y, ARTICULATIONS[k], d.chair)));
// La bague : à l'annulaire, sur sa première phalange.
const [M, PIP] = [ARTICULATIONS[1][1], ARTICULATIONS[1][2]];
const BAGUE: Pt2 = [M[0] + 0.42 * (PIP[0] - M[0]), M[1] + 0.42 * (PIP[1] - M[1])];

/** Un os : un bâtonnet serré au bord, un peu écarté de ses voisins à l'articulation. */
function unOs(P: Pinceau, a: Pt2, b: Pt2, w: number, t0: number) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), [ux, uy] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  const [a2, b2]: Pt2[] = [[a[0] + ux * (w + 1), a[1] + uy * (w + 1)], [b[0] - ux * (w + 1), b[1] - uy * (w + 1)]];
  P.semer((x, y) => distSeg(x, y, a2, b2) <= w, [Math.min(a[0], b[0]) - w, Math.min(a[1], b[1]) - w, Math.max(a[0], b[0]) + w, Math.max(a[1], b[1]) + w], {
    d: 0.95,
    r: 0.7,
    c: "encre",
    proba: (x, y) => (distSeg(x, y, a2, b2) > w - 1.3 ? 1 : 0.35),
    t0,
    t1: t0 + 0.06,
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : la plaque.
  P.trace([[92, 14], [268, 14], [268, 236], [92, 236]], { ferme: true, pas: 3.4, r: 0.6, c: "pale" });
  // La chair : un voile que les rayons traversent.
  P.etape("souffle");
  P.semer(dansChair, [110, 40, 256, 236], {
    d: 1.6,
    r: 0.6,
    c: (x, y) => (dansChair(x + 2.2, y) && dansChair(x - 2.2, y) && dansChair(x, y + 2.2) && dansChair(x, y - 2.2) ? "pale" : "gris"),
    proba: (x, y) => (dansChair(x + 2.2, y) && dansChair(x - 2.2, y) && dansChair(x, y + 2.2) && dansChair(x, y - 2.2) ? 0.12 : 1),
  });
  // Le poignet : les os de l'avant-bras et ceux du carpe.
  P.etape("goutte");
  unOs(P, [162, 238], [161, 206], 4.2, 0);
  unOs(P, [192, 238], [187, 206], 5.6, 0);
  for (const [x, y] of [[163, 194], [172, 193], [181, 193], [190, 195], [165, 203], [174, 202], [183, 202], [192, 204]] as Pt2[]) P.disque(x, y, 4, { d: 0.95, r: 0.65, c: "encre", proba: (px, py) => (Math.hypot(px - x, py - y) > 2.8 ? 1 : 0.4), t0: 0.05, t1: 0.15 });
  // Les os de chaque doigt, de l'auriculaire au pouce.
  ARTICULATIONS.forEach((pts) => {
    P.etape("tic");
    pts.slice(1).forEach((b, k) => unOs(P, pts[k], b, k === 0 ? 4.2 : Math.max(2.8, 3.9 - 0.5 * (k - 1)), 0.05 * k));
  });
  // L'anneau qu'elle porte au doigt.
  P.etape("carillon");
  const a = rad(DOIGTS[1].a), [ux, uy, vx, vy] = [Math.sin(a), -Math.cos(a), Math.cos(a), Math.sin(a)];
  P.semer(
    (x, y) => {
      const [u, v] = [(x - BAGUE[0]) * vx + (y - BAGUE[1]) * vy, (x - BAGUE[0]) * ux + (y - BAGUE[1]) * uy];
      return Math.abs(u) <= 11 && Math.abs(v - 0.012 * u * u) <= 2.6;
    },
    [BAGUE[0] - 13, BAGUE[1] - 8, BAGUE[0] + 13, BAGUE[1] + 8],
    { d: 0.8, r: 0.75, c: "rose" },
  );
};

// Le faisceau balaie la plaque de haut en bas ; la bague luit.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", (_p, _i, t) => [0, 0, 1 + 0.35 * Math.max(0, Math.sin(t * 2.4)) ** 4, 1]],
  [(p) => p.e >= 2, vies.vague({ axe: "y", v: 60, long: 260, ampl: 0.55, large: 140 })],
);
