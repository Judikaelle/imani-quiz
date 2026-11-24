/* f273965b-0724-4c42-846c-92992fb37121 — Comment appelle-t-on l'opération mathématique inverse de la multiplication ? → La division. Dix billes ; une flèche « ÷ 2 » et une flèche « × 0,5 » descendent chacune de part et d'autre et tombent sur les mêmes cinq billes. */
import { proche, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "mathdivision";
const DIX = Array.from({ length: 10 }, (_, k) => [81 + k * 22, 48] as [number, number]);
const CINQ = Array.from({ length: 5 }, (_, k) => [136 + k * 22, 196] as [number, number]);
// Une flèche courbe (une courbe de Bézier), et sa pointe.
const fleche = (P: Pinceau, a: [number, number], c: [number, number], b: [number, number]) => {
  const n = 46;
  for (let k = 0; k <= n; k++) {
    const u = k / n, v = 1 - u;
    P.point(v * v * a[0] + 2 * u * v * c[0] + u * u * b[0], v * v * a[1] + 2 * u * v * c[1] + u * u * b[1], 1, "encre", 0.3 * u);
  }
  const L = Math.hypot(b[0] - c[0], b[1] - c[1]), ux = (b[0] - c[0]) / L, uy = (b[1] - c[1]) / L;
  for (const s of [1, -1]) P.ligne(b[0], b[1], b[0] - 11 * ux + s * 7 * uy, b[1] - 11 * uy - s * 7 * ux, { pas: 1.6, r: 1, c: "encre", t0: 0.3, t1: 0.33 });
};
export const dessin: Dessin = (P) => {
  // Les dix billes.
  P.etape("souffle");
  DIX.forEach(([x, y], k) => P.bille(x, y, 7, "encre", k * 0.03));
  // Diviser par deux…
  P.etape("goutte");
  fleche(P, [100, 66], [42, 140], [124, 182]);
  P.texte(46, 124, "÷ 2", { police: "sans", gras: true, taille: 22, c: "encre", aligne: "left" });
  // … ou multiplier par un demi.
  P.etape("goutte");
  fleche(P, [260, 66], [318, 140], [236, 182]);
  P.texte(316, 124, "× 0,5", { police: "sans", gras: true, taille: 22, c: "encre", aligne: "right" });
  // Les mêmes cinq billes au bout des deux chemins.
  P.etape("carillon");
  CINQ.forEach(([x, y], k) => P.bille(x, y, 7, "rose", k * 0.04));
};
// Les cinq billes du résultat s'allument tour à tour.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  return [0, 0, proche(p.x, p.y, CINQ) === Math.floor(t * 2.2) % 5 ? 1.45 : 1, 1];
};
