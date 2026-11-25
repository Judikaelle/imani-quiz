/* 84f61421-312a-447a-8ad1-8bc8f1736bfd — Quel théorème d'analyse énonce que toute fonction continue sur un intervalle [a, b] prend au moins une fois toute valeur comprise entre f(a) et f(b) ? → Le théorème des valeurs intermédiaires. Une courbe continue part sous l'axe en a et finit au-dessus en b, donc le traverse ; dessous, la dichotomie coupe l'intervalle en deux six fois et se resserre sur la racine c. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "tvidichotomie";

const XA = 48, XB = 312, Y0 = 100;
// La fonction, en unités de la toile : négative en a, positive en b, continue entre les deux.
const F = (u: number) => -48 + 112 * u + 20 * Math.sin(4.2 * u) - 26 * u * u;
const xDe = (u: number) => XA + (XB - XA) * u;
const yDe = (u: number) => Y0 - F(u);
// La dichotomie, calculée pour de vrai : six intervalles, chacun moitié du précédent.
const INTERVALLES: [number, number][] = [[0, 1]];
for (let k = 1; k < 6; k++) {
  const [lo, hi] = INTERVALLES[k - 1], m = (lo + hi) / 2;
  INTERVALLES.push(F(lo) * F(m) <= 0 ? [lo, m] : [m, hi]);
}
let [LO, HI] = [0, 1];
for (let k = 0; k < 40; k++) {
  const m = (LO + HI) / 2;
  if (F(LO) * F(m) <= 0) HI = m;
  else LO = m;
}
const RACINE = xDe(LO);
const YL = 166, EL = 10.5;

export const dessin: Dessin = (P) => {
  // Le décor : l'axe, où vit la valeur 0.
  P.ligne(XA - 18, Y0, XB + 18, Y0, { pas: 3.2, r: 0.6, c: "gris" });
  // La courbe, d'un seul trait : elle ne saute pas.
  P.etape("souffle");
  const pts: [number, number][] = Array.from({ length: 81 }, (_, k): [number, number] => [xDe(k / 80), yDe(k / 80)]);
  P.trace(pts, { pas: 2.1, r: 0.95, c: "encre", t0: 0, t1: 0.3 });
  // f(a), sous l'axe ; f(b), au-dessus.
  for (const u of [0, 1]) {
    P.etape("goutte");
    P.ligne(xDe(u), Y0, xDe(u), yDe(u), { pas: 2.6, r: 0.6, c: "gris" });
    P.bille(xDe(u), yDe(u), 4, "bleu", 0);
    P.texte(xDe(u), u ? Y0 + 16 : Y0 - 8, u ? "b" : "a", { police: "sans", gras: true, taille: 15, c: "encre" });
  }
  // La dichotomie : on coupe en deux, on garde la moitié où le signe change.
  INTERVALLES.forEach(([lo, hi], k) => {
    P.etape("tic");
    const y = YL + k * EL;
    P.ligne(xDe(lo), y, xDe(hi), y, { pas: 2, r: 0.8, c: "bleu", t0: 0, t1: 0.1 });
    for (const u of [lo, hi]) P.ligne(xDe(u), y - 3.5, xDe(u), y + 3.5, { pas: 1.4, r: 0.7, c: "bleu" });
  });
  // La racine : la courbe touche l'axe en c.
  P.etape("carillon");
  P.ligne(RACINE, Y0 + 6, RACINE, YL + 5 * EL + 8, { pas: 3, r: 0.7, c: "rose", t0: 0, t1: 0.2 });
  P.bille(RACINE, Y0, 5, "rose", 0);
  P.texte(RACINE + 9, Y0 + 19, "c", { police: "sans", gras: true, taille: 17, c: "rose", aligne: "left" });
};

// Les intervalles s'allument l'un après l'autre, de plus en plus serrés.
export const vie: Vie = vies.tour(INTERVALLES.map(([lo, hi], k) => [(xDe(lo) + xDe(hi)) / 2, YL + k * EL]), {
  filtre: (p) => p.e >= 4 && p.e <= 9,
  v: 2,
  ampl: 1.6,
});
