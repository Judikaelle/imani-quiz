/* d948d254-92a5-42a5-979a-86dc1b97d302 — Quelle structure cellulaire, surnommée la « centrale énergétique de la cellule », produit l'ATP nécessaire à ses activités ? → La mitochondrie. Une cellule et son noyau ; les mitochondries s'y allument une à une, serrées d'un côté, les unes en fils, les autres en granules, comme le dit leur nom grec. */
import { distSeg, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "biomitochondrie";

const CX = 180, CY = 98, RX = 138, RY = 72;
const NX = 104, NY = 96, NR = 25;
// [x, y, angle, longueur, ondulation] : les longues sont des fils, les courtes (longueur 0) des granules.
const MITOS: [number, number, number, number, number][] = [
  [106, 60, 0.3, 36, 3], [78, 124, 0, 0, 0], [158, 48, 0, 0, 0],
  [226, 50, 0.2, 56, 4], [294, 84, -1.2, 26, 2], [204, 84, 0, 0, 0], [248, 98, 0.1, 58, 5], [298, 108, 0, 0, 0],
  [222, 128, -0.25, 50, 4], [272, 138, 0, 0, 0], [180, 116, 0, 0, 0], [188, 150, 0, 0, 0],
  // Les deux que nomment les étiquettes : un fil, puis un granule.
  [126, 150, -0.08, 84, 6], [238, 148, 0, 0, 0],
];
const FIL = MITOS.length - 2;
const W_FIL = 5, W_GRAIN = 7.5;
/** La ligne médiane d'un fil, qui ondule. */
const axe = ([x, y, a, l, o]: (typeof MITOS)[number]): [number, number][] =>
  Array.from({ length: 13 }, (_, k): [number, number] => {
    const s = -l / 2 + (l * k) / 12, n = o * Math.sin((k / 12) * 2 * Math.PI);
    return [x + s * Math.cos(a) - n * Math.sin(a), y + s * Math.sin(a) + n * Math.cos(a)];
  });
const pres = (px: number, py: number, pts: [number, number][]) => {
  let m = Infinity;
  for (let k = 1; k < pts.length; k++) m = Math.min(m, distSeg(px, py, pts[k - 1], pts[k]));
  return m;
};

/** Une mitochondrie : sa membrane serrée, et ses crêtes dedans, une sur deux de chaque côté. */
function mito(P: Pinceau, m: (typeof MITOS)[number]) {
  const [x, y, , l] = m;
  const o = { d: 1.05, r: 0.62, fond: 0.1, e: 1.3, t0: 0, t1: 0.12 };
  if (!l) {
    forme(P, (px, py) => Math.hypot(px - x, py - y) <= W_GRAIN, [x - 9, y - 9, x + 9, y + 9], "rose", o);
    for (const s of [-2.8, 2.8]) P.ligne(x + s, y - Math.sign(s) * W_GRAIN * 0.8, x + s, y + Math.sign(s) * W_GRAIN * 0.25, { pas: 1.1, r: 0.5, c: "rose", t0: 0.1 });
    return;
  }
  const pts = axe(m);
  const [b0, b1] = [Math.min(...pts.map((p) => p[0])) - 8, Math.max(...pts.map((p) => p[0])) + 8];
  const [c0, c1] = [Math.min(...pts.map((p) => p[1])) - 8, Math.max(...pts.map((p) => p[1])) + 8];
  forme(P, (px, py) => pres(px, py, pts) <= W_FIL, [b0, c0, b1, c1], "rose", o);
  for (let k = 1; k < pts.length - 1; k++) {
    const [[ax, ay], [bx, by]] = [pts[k - 1], pts[k + 1]];
    const L = Math.hypot(bx - ax, by - ay);
    const [nx, ny] = [-(by - ay) / L, (bx - ax) / L];
    const c = k % 2 ? 1 : -1;
    const [px, py] = pts[k];
    P.ligne(px + c * W_FIL * 0.85 * nx, py + c * W_FIL * 0.85 * ny, px - c * W_FIL * 0.2 * nx, py - c * W_FIL * 0.2 * ny, { pas: 1.1, r: 0.5, c: "rose", t0: 0.1 });
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : la membrane de la cellule, et son noyau.
  for (const k of [0, 3]) P.trace(Array.from({ length: 90 }, (_, i): [number, number] => [CX + (RX - k) * Math.cos((i * Math.PI) / 45), CY + (RY - k) * Math.sin((i * Math.PI) / 45)]), { ferme: true, pas: 2.6, r: 0.7, c: "gris" });
  P.cercle(NX, NY, NR, { pas: 2, r: 0.7, c: "gris" });
  P.disque(NX, NY, NR - 3, { d: 4, r: 0.55, c: "pale" });
  P.disque(NX + 4, NY - 3, 7, { d: 1.6, r: 0.6, c: "gris" });
  // Les mitochondries, une à une : peu près du noyau, serrées de l'autre côté.
  MITOS.forEach((m, k) => {
    P.etape(k === MITOS.length - 1 ? "carillon" : k === FIL ? "goutte" : "tic");
    mito(P, m);
    if (k === FIL) {
      P.ligne(116, 192, 122, 162, { pas: 2.4, r: 0.6, c: "gris", t0: 0.15, t1: 0.25 });
      P.texte(108, 208, "mitos = fil", { police: "sans", gras: true, taille: 14, c: "encre" });
    }
    if (k === MITOS.length - 1) {
      P.ligne(250, 192, 240, 159, { pas: 2.4, r: 0.6, c: "gris", t0: 0.15, t1: 0.25 });
      P.texte(262, 208, "chondros = granule", { police: "sans", gras: true, taille: 14, c: "rose" });
    }
  });
};

// Chaque mitochondrie bat comme une pile qui se charge, chacune à son rythme.
export const vie: Vie = (p, _i, t) => {
  if (p.e < 1 || p.c !== "rose") return [0, 0, 1, 1];
  const k = p.e - 1;
  const [x, y] = MITOS[k];
  const s = 0.09 * Math.max(0, Math.sin(t * 2.4 - k * 0.9)) ** 2;
  return [(p.x - x) * s, (p.y - y) * s, 1, 1];
};
