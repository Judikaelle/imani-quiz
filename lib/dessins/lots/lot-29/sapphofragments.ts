/* c0135ce9-1b0c-4886-b04f-c39bc31ba636 — Quelle poétesse grecque, qui vivait sur l'île de Lesbos vers 600 av. J.-C., a chanté l'amour, notamment entre femmes, dans des poèmes dont il ne reste surtout que des fragments ? → Sappho. Les neuf livres que connaissaient les Anciens, neuf rouleaux dans leur casier, et ce qui en reste : des lambeaux de papyrus, et un seul poème entier, l'Ode à Aphrodite, en rose. */
import { aplat, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "sapphofragments";

// Le casier : trois rangs de trois, un rouleau vu par le bout dans chaque case.
const CX0 = 36, CY0 = 34, CASE = 38;
const ROULEAUX: [number, number][] = Array.from({ length: 9 }, (_, k): [number, number] => [CX0 + (k % 3) * CASE + CASE / 2, CY0 + Math.floor(k / 3) * CASE + CASE / 2]);
// Les lambeaux, autour du seul poème entier.
const FEUILLE = { x0: 234, y0: 58, x1: 284, y1: 128 };
const LAMBEAUX: [number, number, number][] = [
  [192, 40, 16], [262, 26, 12], [322, 42, 15], [188, 106, 14], [328, 104, 15], [196, 200, 16],
  [262, 208, 13], [326, 196, 16],
];

/** Un rouleau vu par le bout : la spirale du papyrus enroulé. */
function rouleau(P: Pinceau, x: number, y: number) {
  const pts: [number, number][] = Array.from({ length: 90 }, (_, k): [number, number] => {
    const u = k / 89, a = u * 3.2 * 2 * Math.PI, r = 2 + 12 * u;
    return [x + r * Math.cos(a), y + r * Math.sin(a)];
  });
  P.trace(pts, { pas: 1.5, r: 0.7, c: "gris", t0: 0, t1: 0.12 });
}

/** Un lambeau déchiré, avec deux ou trois bouts de lignes d'écriture. */
function lambeau(P: Pinceau, x: number, y: number, R: number) {
  const n = 9;
  const pts: [number, number][] = Array.from({ length: n }, (_, k): [number, number] => {
    const a = (2 * Math.PI * k) / n + P.rng() * 0.3, r = R * (0.6 + 0.45 * P.rng());
    return [x + r * Math.cos(a), y + 0.8 * r * Math.sin(a)];
  });
  aplat(P, pts, "jaune", { d: 1.4, r: 0.65, fond: 0.3, bord: 1.8 });
  P.trace(pts, { ferme: true, pas: 1.6, r: 0.7, c: "orange", t0: 0, t1: 0.1 });
  for (let l = -1; l <= 1; l++) {
    const yy = y + l * 5, demi = R * (0.5 - 0.12 * Math.abs(l));
    for (let xx = x - demi; xx <= x + demi; xx += 1.7) if (P.rng() < 0.85) P.point(xx, yy, 0.7, "encre", 0.08);
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : le casier de bois.
  for (let k = 0; k <= 3; k++) {
    P.ligne(CX0, CY0 + k * CASE, CX0 + 3 * CASE, CY0 + k * CASE, { pas: 3, r: 0.6, c: "pale" });
    P.ligne(CX0 + k * CASE, CY0, CX0 + k * CASE, CY0 + 3 * CASE, { pas: 3, r: 0.6, c: "pale" });
  }
  // Les neuf livres, un par un.
  ROULEAUX.forEach(([x, y], k) => {
    P.etape("tic");
    rouleau(P, x, y);
    if (k === 8) P.texte(CX0 + 1.5 * CASE, CY0 + 3 * CASE + 30, "9 livres", { police: "sans", gras: true, taille: 17, c: "gris" });
  });
  // Ce qui en reste : des lambeaux.
  LAMBEAUX.forEach(([x, y, R]) => {
    P.etape("goutte");
    lambeau(P, x, y, R);
  });
  // Un seul poème entier.
  P.etape("carillon");
  const { x0, y0, x1, y1 } = FEUILLE;
  P.trace(rect(x0, y0, x1, y1), { ferme: true, pas: 1.5, r: 0.85, c: "rose", t0: 0, t1: 0.15 });
  [26, 34, 30, 36, 22, 32, 28, 18].forEach((long, l) => {
    const yy = y0 + 10 + l * 7.5;
    for (let xx = x0 + 7; xx <= x0 + 7 + long; xx += 1.8) P.point(xx, yy, 0.7, "rose", 0.12 + 0.03 * l);
  });
  P.texte((x0 + x1) / 2, y1 + 30, "Ode à Aphrodite", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Les lambeaux se rapprochent du poème entier sans jamais le rejoindre ; les rouleaux tournent un peu.
const FX = (FEUILLE.x0 + FEUILLE.x1) / 2, FY = (FEUILLE.y0 + FEUILLE.y1) / 2;
export const vie: Vie = (p, _i, t) => {
  if (p.e >= 10 && p.e <= 9 + LAMBEAUX.length) {
    const [x, y] = LAMBEAUX[p.e - 10];
    const s = 0.08 * (0.5 - 0.5 * Math.cos(t * 0.9 + p.e * 0.7));
    return [(FX - x) * s, (FY - y) * s, 1, 1];
  }
  if (p.e >= 1 && p.e <= 9) {
    const [x, y] = ROULEAUX[p.e - 1];
    const a = 0.15 * Math.sin(t * 1.1 + p.e);
    const dx = p.x - x, dy = p.y - y;
    return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
  }
  return [0, 0, 1, 1];
};
