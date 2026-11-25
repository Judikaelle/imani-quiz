/* 3f0f30bb-1fa2-43bd-9a75-c03d2e4c94a0 — Comment appelle-t-on une matrice carrée dont tous les éléments sont nuls, à l'exception éventuelle de ceux alignés du coin supérieur gauche au coin inférieur droit ? → Une matrice diagonale. Une matrice 5 × 5 entre ses crochets : vingt zéros, puis cinq termes roses posés un à un du coin haut gauche au coin bas droit, que la diagonale relie au carillon. */
import { anneau, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "matricediag";

const N = 5, PAS = 36, X0 = 180 - 2 * PAS, Y0 = 120 - 2 * PAS;
const CASE = (i: number, j: number): [number, number] => [X0 + j * PAS, Y0 + i * PAS];
const DIAG = Array.from({ length: N }, (_, k) => CASE(k, k));
const [HAUT, BAS] = [Y0 - 26, Y0 + 4 * PAS + 26];

export const dessin: Dessin = (P) => {
  // Le décor : les deux crochets de la matrice.
  for (const [x, s] of [[X0 - 30, 1], [X0 + 4 * PAS + 30, -1]] as const)
    P.trace([[x + s * 9, HAUT], [x, HAUT], [x, BAS], [x + s * 9, BAS]], { pas: 2.4, r: 0.9, c: "gris" });
  // Les vingt zéros, d'un souffle.
  P.etape("souffle");
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      if (i === j) continue;
      const [x, y] = CASE(i, j);
      anneau(P, x, y, 5.5, 8, 1.8, "gris", { d: 1.2, r: 0.6, t: () => (0.3 * (i + j)) / 8 });
    }
  // Les cinq termes de la diagonale, un à un.
  DIAG.forEach(([x, y]) => {
    P.etape("goutte");
    P.bille(x, y, 8, "rose", 0);
  });
  // La diagonale, du coin haut gauche au coin bas droit.
  P.etape("carillon");
  P.ligne(X0 - 24, Y0 - 24, X0 + 4 * PAS + 24, Y0 + 4 * PAS + 24, { pas: 3, r: 0.9, c: "rose", t0: 0, t1: 0.35 });
};

// Les termes de la diagonale s'allument l'un après l'autre, du haut vers le bas.
export const vie: Vie = vies.tour(DIAG, { filtre: (p) => p.c === "rose", v: 1.8, ampl: 1.5 });
