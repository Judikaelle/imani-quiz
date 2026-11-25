/* 0f95b213-d56a-4ffc-82a8-87f23d43f454 — Comment appelle-t-on, en statistiques, la moyenne des carrés des écarts à la moyenne, mesure de la dispersion d'un ensemble de données ? → La variance. Quatre valeurs autour de leur moyenne, un carré bâti sur chaque écart (1, 25, 9 et 1 cases, 36 en tout) : leur moyenne est le carré rose de 9 cases, la variance, et son côté de 3 cases l'écart-type. */
import { aplat, rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "statvariance";

const U = 14; // le côté d'une case
const YM = 140; // la ligne de la moyenne
// Les écarts à la moyenne : leur somme est nulle, la ligne est donc bien leur moyenne.
const ECARTS = [-1, 5, -3, -1];
const XS = [30, 66, 156, 216];
const yDe = (d: number) => YM - d * U;
// Le carré bâti sur l'écart k : son côté gauche est l'écart lui-même.
const carre = (k: number): [number, number, number] => {
  const a = Math.abs(ECARTS[k]) * U;
  return [XS[k], Math.min(YM, yDe(ECARTS[k])), a];
};
// La moyenne des carrés : (1 + 25 + 9 + 1) / 4 = 9 cases, un carré de 3 sur 3.
const RX = 276, RY = YM - 21, RC = 3 * U;

/** Un carré de n × n cases : le bord net, les cases en traits fins. */
function quadrille(P: Pinceau, x: number, y: number, n: number, c: Couleur, grille: Couleur) {
  const a = n * U;
  for (let i = 1; i < n; i++) {
    P.ligne(x + i * U, y, x + i * U, y + a, { pas: 2.6, r: 0.5, c: grille, t0: 0.1, t1: 0.2 });
    P.ligne(x, y + i * U, x + a, y + i * U, { pas: 2.6, r: 0.5, c: grille, t0: 0.1, t1: 0.2 });
  }
  P.trace(rect(x, y, x + a, y + a), { ferme: true, pas: 1.6, r: 0.85, c, t0: 0, t1: 0.15 });
}

export const dessin: Dessin = (P) => {
  // Le décor : la ligne de la moyenne.
  P.ligne(18, YM, 240, YM, { pas: 4, r: 0.6, c: "gris" });
  // Les quatre valeurs.
  P.etape("souffle");
  ECARTS.forEach((d, k) => P.bille(XS[k], yDe(d), 4, "encre", 0.08 * k));
  // Un carré sur chaque écart.
  ECARTS.forEach((d, k) => {
    P.etape("goutte");
    const [x, y] = carre(k);
    quadrille(P, x, y, Math.abs(d), "encre", "gris");
  });
  // Leur moyenne : la variance ; son côté, l'écart-type.
  P.etape("carillon");
  aplat(P, rect(RX, RY, RX + RC, RY + RC), "rose", { fond: 0.12, bord: 1.5, d: 2.2, r: 0.5 });
  quadrille(P, RX, RY, 3, "rose", "rose");
  P.ligne(RX, RY + RC + 8, RX + RC, RY + RC + 8, { pas: 1.6, r: 0.8, c: "rose" });
  for (const x of [RX, RX + RC]) P.ligne(x, RY + RC + 4, x, RY + RC + 12, { pas: 1.6, r: 0.8, c: "rose" });
  P.texte(RX + RC / 2, RY - 13, "variance", { police: "sans", gras: true, taille: 15, c: "rose" });
  P.texte(RX + RC / 2, RY + RC + 24, "écart-type", { police: "sans", gras: true, taille: 13, c: "rose" });
};

// Les quatre carrés s'allument tour à tour ; leur moyenne, en rose, respire.
const CENTRES = ECARTS.map((_, k) => {
  const [x, y, a] = carre(k);
  return [x + a / 2, y + a / 2];
});
export const vie: Vie = vies.selon(
  [(p) => p.e >= 2 && p.e <= 5, vies.tour(CENTRES, { v: 1.6, ampl: 1.6 })],
  [(p) => p.e === 6, vies.respire(RX + RC / 2, RY + RC / 2, { ampl: 0.05, v: 1.8 })],
);
