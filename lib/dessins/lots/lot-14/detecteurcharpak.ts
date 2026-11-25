/* 0cab1073-a072-40ad-b9ee-a138d30966f1 — En 1992, Georges Charpak reçoit le prix Nobel de physique pour l'invention de quel détecteur de particules, qui a révolutionné la physique expérimentale ? → La chambre proportionnelle multifils. Une boîte de gaz tendue de fils parallèles : une particule la traverse, seuls les fils de son passage s'allument, et leur signal dessine sa trace sur l'écran de l'ordinateur. */
import { rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "detecteurcharpak";

// La chambre : une boîte de gaz, treize fils tendus de haut en bas.
const X0 = 24, X1 = 232, Y0 = 52, Y1 = 212;
const FILS = Array.from({ length: 13 }, (_, k) => 36 + k * 16);
// La trace de la particule : elle entre par le haut et ressort par le bas.
const A: [number, number] = [86, 20], B: [number, number] = [176, 232];
const yDe = (x: number) => A[1] + ((x - A[0]) * (B[1] - A[1])) / (B[0] - A[0]);
const xDe = (y: number) => A[0] + ((y - A[1]) * (B[0] - A[0])) / (B[1] - A[1]);
const TOUCHES = FILS.filter((x) => x > xDe(Y0) && x < xDe(Y1));
// L'écran de l'ordinateur, à droite.
const E0 = 262, E1 = 342, F0 = 92, F1 = 160;
const ECRAN = (x: number) => E0 + 8 + ((x - X0) * (E1 - E0 - 16)) / (X1 - X0);
const ECRANY = (y: number) => F0 + 6 + ((y - Y0) * (F1 - F0 - 12)) / (Y1 - Y0);

export const dessin: Dessin = (P) => {
  // Le décor : le câble qui part des fils vers l'écran.
  P.ligne(X1, 40, 302, 40, { pas: 3.4, r: 0.6, c: "pale" });
  P.ligne(302, 40, 302, F0 - 2, { pas: 3.4, r: 0.6, c: "pale" });
  P.ligne(X0 + 6, 40, X1, 40, { pas: 3.4, r: 0.6, c: "pale" });
  // La boîte, pleine de gaz.
  P.etape("souffle");
  P.trace(rect(X0, Y0, X1, Y1), { ferme: true, pas: 1.6, r: 0.9, c: "encre", t0: 0, t1: 0.3 });
  P.semer((x, y) => x > X0 + 3 && x < X1 - 3 && y > Y0 + 3 && y < Y1 - 3, [X0, Y0, X1, Y1], { d: 7, r: 0.6, c: "pale" });
  // Les fils, tous pareils, chacun un compteur.
  P.etape("goutte");
  FILS.forEach((x, k) => {
    P.ligne(x, Y0, x, Y1, { pas: 2.4, r: 0.55, c: "gris", t0: 0.02 * k, t1: 0.02 * k + 0.15 });
    P.ligne(x, 40, x, Y0, { pas: 3, r: 0.45, c: "pale" });
  });
  // L'écran, encore vide.
  P.trace(rect(E0, F0, E1, F1), { ferme: true, pas: 1.6, r: 0.9, c: "encre" });
  P.ligne(292, F1 + 4, 292, F1 + 12, { pas: 1.6, r: 0.8, c: "encre" });
  P.ligne(312, F1 + 4, 312, F1 + 12, { pas: 1.6, r: 0.8, c: "encre" });
  P.ligne(280, F1 + 13, 324, F1 + 13, { pas: 1.6, r: 0.9, c: "encre" });
  // La particule traverse.
  P.etape("souffle");
  P.ligne(A[0], A[1], B[0], B[1], { pas: 2.2, r: 1, c: "orange", t0: 0, t1: 0.3 });
  // Seuls les fils de son passage s'allument, et leur signal remonte.
  TOUCHES.forEach((x) => {
    P.etape("tic");
    const y = yDe(x);
    P.ligne(x, Math.max(Y0, y - 14), x, Math.min(Y1, y + 14), { pas: 1.5, r: 1, c: "rose", t0: 0, t1: 0.06 });
    P.disque(x, 40, 3.2, { d: 1, r: 0.7, c: "rose", t0: 0.06, t1: 0.1 });
  });
  // Et l'ordinateur reçoit la trace, tout de suite.
  P.etape("carillon");
  TOUCHES.forEach((x, k) => P.bille(ECRAN(x), ECRANY(yDe(x)), 2.4, "rose", 0.03 * k));
  P.ligne(ECRAN(xDe(Y0)), ECRANY(Y0), ECRAN(xDe(Y1)), ECRANY(Y1), { pas: 3, r: 0.55, c: "rose", t0: 0.2, t1: 0.3 });
};

// Les fils touchés s'allument tour à tour ; la particule file le long de sa trace.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose" && p.x < X1 && p.y > Y0 - 2, vies.tour(TOUCHES.map((x) => [x, yDe(x)]), { v: 4, ampl: 1.6 })],
  [(p) => p.c === "orange", vies.vague({ axe: "y", v: 140, long: 240, ampl: 1, large: 120 })],
);
