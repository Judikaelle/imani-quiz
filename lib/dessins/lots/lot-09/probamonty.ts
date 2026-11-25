/* 7b3e65ea-650a-40be-b0e1-b6318bc0cf77 — Dans le paradoxe de Monty Hall, quelle est la probabilité de gagner la voiture en changeant de porte ? → 2/3, contre 1/3 en gardant son choix initial. Trois portes : sous la porte choisie, un tiers (douze points) ; le présentateur ouvre la troisième, perdante, et les deux tiers (vingt-quatre points, le double) se posent sous la seule porte restante. */
import { rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "probamonty";
const SOL = 150, HAUT = 40, L = 30, PAS = 6.5;
const PORTES = [70, 180, 290];
// Un tiers : 4 colonnes × 3 rangs ; deux tiers : 4 × 6, le double.
const TAS = (x: number, rangs: number): [number, number][] =>
  Array.from({ length: 4 * rangs }, (_, k) => [x - 1.5 * PAS + (k % 4) * PAS, SOL + 12 + Math.floor(k / 4) * PAS]);
const TIERS = TAS(PORTES[0], 3);
const DEUX_TIERS = TAS(PORTES[1], 6);
const BATTANT: [number, number][] = [[PORTES[2] + L, HAUT], [PORTES[2] + L + 24, HAUT + 14], [PORTES[2] + L + 24, SOL - 10], [PORTES[2] + L, SOL]];

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(20, SOL, 340, SOL, { pas: 3.4, r: 0.6, c: "pale" });
  // Les trois portes : deux battants fermés, et le chambranle de la troisième.
  P.etape("souffle");
  PORTES.forEach((x, k) => {
    P.trace(rect(x - L, HAUT, x + L, SOL), { ferme: true, pas: 1.8, r: 0.85, c: "encre" });
    if (k < 2) {
      P.trace(rect(x - L + 7, HAUT + 8, x + L - 7, HAUT + 46), { ferme: true, pas: 2.4, r: 0.5, c: "gris" });
      P.trace(rect(x - L + 7, HAUT + 56, x + L - 7, SOL - 8), { ferme: true, pas: 2.4, r: 0.5, c: "gris" });
      P.bille(x + L - 9, HAUT + 54, 2.4, "encre", 0.1);
    }
  });
  // Le premier choix : un tiers des chances.
  P.etape("goutte");
  P.semer((x, y) => y > 20 + Math.abs(x - PORTES[0]) * 1.2, [PORTES[0] - 9, 20, PORTES[0] + 9, 31], { d: 1.1, r: 0.6, c: "gris" });
  TIERS.forEach(([x, y], k) => P.point(x, y, 2, "gris", 0.01 * k));
  P.texte(PORTES[0], 216, "1/3", { police: "titre", taille: 28, c: "gris" });
  // Le présentateur ouvre une porte perdante : le noir derrière, le battant rabattu.
  P.etape("faux");
  P.semer((x, y) => x > PORTES[2] - L + 2 && x < PORTES[2] + L - 2 && y > HAUT + 2 && y < SOL - 1, [PORTES[2] - L, HAUT, PORTES[2] + L, SOL], {
    d: 2.6,
    r: 0.55,
    c: "gris",
    proba: () => 0.5,
  });
  P.trace(BATTANT, { ferme: true, pas: 1.6, r: 0.8, c: "encre" });
  P.bille(PORTES[2] + L + 18, HAUT + 56, 2, "encre", 0.1);
  // Les deux tiers se posent sur la seule porte restante.
  P.etape("carillon");
  P.trace(rect(PORTES[1] - L - 3, HAUT - 3, PORTES[1] + L + 3, SOL), { ferme: true, pas: 2, r: 0.7, c: "rose" });
  DEUX_TIERS.forEach(([x, y], k) => P.point(x, y, 2, "rose", 0.008 * k));
  P.texte(PORTES[1], 216, "2/3", { police: "titre", taille: 28, c: "rose" });
};

// Le battant ouvert bat sur ses gonds (il s'ouvre et se referme un peu, autour de sa charnière) ; les deux tiers s'allument rang par rang.
export const vie: Vie = vies.selon(
  [(p) => p.e === 3 && p.c === "encre", (p, _i, t) => [(p.x - PORTES[2] - L) * 0.18 * Math.sin(t * 1.4), 0, 1, 1]],
  [(p) => p.c === "rose" && p.y > SOL, vies.tour(Array.from({ length: 6 }, (_, r) => [PORTES[1], SOL + 12 + r * PAS]), { v: 3, ampl: 1.5 })],
);
