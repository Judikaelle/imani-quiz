/* a193bd8f-5d7d-44e8-85d2-6a6c11bfda0b — Comment définit-on la demi-vie (ou période radioactive) d'un isotope radioactif ? → La durée au bout de laquelle la moitié des noyaux radioactifs initiaux se sont désintégrés. Sept colonnes de 64 noyaux : à chaque demi-vie il en reste la moitié (64, 32, 16, 8, 4, 2, 1), et la courbe ne touche jamais zéro. */
import { dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "demivie64";

const BAS = 204, PAS = 8.6, X0 = 42, ECART = 46;
const RESTE = [64, 32, 16, 8, 4, 2, 1];
const cx = (k: number) => X0 + k * ECART;
// La case j d'une colonne : 4 de large, 16 de haut, remplie depuis le bas.
const caseDe = (k: number, j: number): [number, number] => [cx(k) - 1.5 * PAS + (j % 4) * PAS, BAS - Math.floor(j / 4) * PAS];

export const dessin: Dessin = (P) => {
  P.ligne(16, BAS + 9, 344, BAS + 9, { pas: 3.4, r: 0.6, c: "gris" });
  RESTE.forEach((n, k) => {
    P.etape(k === 0 ? "souffle" : "goutte");
    for (let j = 0; j < 64; j++) {
      const [x, y] = caseDe(k, j);
      if (j < n) P.point(x, y, 2.3, "encre", j * 0.004);
      else P.point(x, y, 1.3, "pale", 0.1);
    }
  });
  P.etape("carillon");
  // La courbe passe par le haut de chaque colonne pleine et file à droite sans toucher l'axe.
  const haut = (u: number) => BAS - 15 * PAS * Math.pow(0.5, u) - 4;
  for (let x = cx(0); x <= 344; x += 2.2) P.point(x, haut((x - cx(0)) / ECART), 1.1, "rose", (0.6 * (x - cx(0))) / 300);
  P.texte(cx(1) + 6, 52, "÷ 2", { police: "sans", gras: true, taille: 22, c: "rose" });
};

// Les noyaux qui restent frémissent, colonne après colonne ; la courbe glisse doucement.
export const vie: Vie = vies.selon(
  [(p) => p.c === "encre" && p.y < BAS + 2, vies.tour(RESTE.map((_, k) => [cx(k), BAS - 50]), { v: 1.6, ampl: 1.35 })],
  [(p) => p.c === "rose" && dist(p.x, p.y, cx(1) + 6, 52) > 20, vies.vague({ v: 110, ampl: 0.9, large: 120 })],
);
