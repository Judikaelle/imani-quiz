/* c2c23be3-329b-45ac-8a67-36cd8009642f — Quel théorème d'analyse énonce que toute suite réelle bornée admet au moins une sous-suite convergente ? → Le théorème de Bolzano-Weierstrass. Trente termes d'une suite sautent entre deux bornes sans jamais se poser ; une sous-suite, cerclée de rose, se resserre sur une limite. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "analysebolzano";

const BORNE_HAUT = 44, BORNE_BAS = 196, LIMITE = 104;
const N = 30;
const xDe = (n: number) => 40 + n * 10;
// Un terme sur trois appartient à la sous-suite : il oscille autour de la limite, de moins en moins.
const SOUS = (n: number) => n % 3 === 1;
const ySous = (n: number) => {
  const k = (n - 1) / 3;
  return LIMITE + (k % 2 ? -1 : 1) * 70 * 0.68 ** k;
};

export const dessin: Dessin = (P) => {
  // Le décor : les deux bornes, et l'axe des rangs.
  for (const y of [BORNE_HAUT, BORNE_BAS]) P.ligne(26, y, 340, y, { pas: 3.2, r: 0.7, c: "gris" });
  P.ligne(26, BORNE_HAUT - 8, 26, BORNE_BAS + 8, { pas: 3.4, r: 0.55, c: "pale" });
  // Les termes, un par un : ils sautent d'une borne à l'autre.
  const pos: [number, number][] = [];
  for (let n = 0; n < N; n++) {
    const y = SOUS(n) ? ySous(n) : BORNE_HAUT + 8 + P.rng() * (BORNE_BAS - BORNE_HAUT - 16);
    pos.push([xDe(n), y]);
    P.etape("tic");
    P.bille(xDe(n), y, 2.8, "encre", 0);
  }
  // La réponse : une sous-suite qui converge.
  P.etape("carillon");
  const sous = pos.filter((_, n) => SOUS(n));
  P.trace(sous, { pas: 2.2, r: 0.6, c: "rose", t0: 0, t1: 0.35 });
  sous.forEach(([x, y], k) => P.cercle(x, y, 6, { pas: 1.6, r: 0.7, c: "rose", t0: (0.35 * k) / sous.length }));
  P.ligne(xDe(N - 1) + 6, LIMITE, 346, LIMITE, { pas: 2.4, r: 0.9, c: "rose" });
};

// Une lueur court le long de la sous-suite, vers la limite.
export const vie: Vie = vies.vague({ filtre: (p) => p.c === "rose", v: 70, ampl: 0.8, large: 300, long: 340 });
