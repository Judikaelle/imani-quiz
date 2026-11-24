/* e173bdf7-6049-4ca9-aaf3-fac3f82631ed — Comment appelle-t-on la valeur centrale d'un ensemble de données ordonné ? → La médiane. Neuf barres rangées, dont une énorme : la moyenne monte avec elle, la médiane — la cinquième, quatre de chaque côté — ne bouge pas. */
import { aplat, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mediane";
const VALEURS = [10, 12, 14, 15, 16, 18, 20, 22, 120];
const BAS = 200, ECH = 1.45, X0 = 52, PAS = 30, LARG = 16;
const MOY = VALEURS.reduce((a, b) => a + b, 0) / VALEURS.length; // 27,4
const yMoy = BAS - MOY * ECH;
const AMPL = 0.2;
const pilier = (P: Parameters<Dessin>[0], k: number, v: number, c: "encre" | "rose") => {
  const x = X0 + k * PAS, haut = BAS - v * ECH;
  aplat(P, rect(x - LARG / 2, haut, x + LARG / 2, BAS), c, { d: c === "rose" ? 1.25 : 1.45, r: c === "rose" ? 0.95 : 0.72, fond: c === "rose" ? 0.9 : 0.4, bord: 2.2, t: (_x, y) => (0.3 * (BAS - y)) / Math.max(1, BAS - haut) });
};
export const dessin: Dessin = (P) => {
  P.ligne(28, BAS + 3, 332, BAS + 3, { pas: 3.4, r: 0.6, c: "pale" });
  VALEURS.forEach((v, k) => {
    if (k === 4) return;
    P.etape(k === 8 ? "tonnerre" : "tic");
    pilier(P, k, v, "encre");
  });
  P.etape("goutte");
  P.ligne(32, yMoy, 328, yMoy, { pas: 4.2, r: 1, c: "gris", t0: 0, t1: 0.25 });
  P.texte(34, yMoy - 8, "moyenne", { aligne: "left", police: "sans", gras: true, taille: 13, c: "gris" });
  P.etape("carillon");
  pilier(P, 4, VALEURS[4], "rose");
  P.texte(X0 + 4 * PAS, BAS + 24, "médiane", { police: "sans", gras: true, taille: 16, c: "rose" });
};
// La valeur extrême grandit et rapetisse : la moyenne la suit, la médiane reste.
export const vie: Vie = (p, _i, t) => {
  const s = AMPL * Math.sin(t * 1.1);
  if (p.c === "encre" && p.x > X0 + 7.5 * PAS) return [0, -(BAS - p.y) * s, 1, 1];
  if (p.c === "gris") return [0, -(VALEURS[8] * ECH * s) / VALEURS.length, 1, 1];
  return [0, 0, 1, 1];
};
