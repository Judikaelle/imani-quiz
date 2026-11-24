/* 274ceea8-f399-45ee-9a9b-f160ca1f7d8e — Comment appelle-t-on la représentation d'un nombre … entre 1 et 10, multiplié par une puissance de 10 ? → La notation scientifique. Les 150 000 000 km de la Terre au Soleil : la virgule saute huit chiffres, un bond par chiffre, et le nombre devient 1,5 × 10⁸ km. */
import { sphere, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "notationsci";
const CHIFFRES = "150000000";
const YC = 112;
const X = [...CHIFFRES].map((_, i) => 80 + i * 22 + Math.floor(i / 3) * 12);
// La place de la virgule après le chiffre j.
const apres = (j: number) => (j === 8 ? X[8] + 12 : (X[j] + X[j + 1]) / 2);
// Les huit bonds, de la fin du nombre jusqu'entre le 1 et le 5.
const BONDS = Array.from({ length: 8 }, (_, k) => [apres(8 - k), apres(7 - k)] as const);
const CENTRES = BONDS.map(([a, b]) => [(a + b) / 2, YC + 22]);
export const dessin: Dessin = (P) => {
  // Le décor : la distance entre les deux astres.
  P.ligne(72, 46, 306, 46, { pas: 4, r: 0.6, c: "pale" });
  P.etape("souffle");
  sphere(P, 42, 46, 26, "jaune", "orange");
  P.etape("goutte");
  P.bille(316, 46, 11, "bleu", 0);
  // Le nombre en entier.
  P.etape("goutte");
  [...CHIFFRES].forEach((ch, i) => P.texte(X[i], YC, ch, { police: "mono", gras: true, taille: 26, c: "encre" }));
  P.texte(X[8] + 30, YC + 2, "km", { police: "sans", gras: true, taille: 15, c: "gris" });
  // La virgule saute huit chiffres, un à un.
  BONDS.forEach(([a, b]) => {
    P.etape("tic");
    const m = (a + b) / 2, h = Math.abs(a - b) / 2;
    for (let k = 0; k <= 10; k++) {
      const u = Math.PI * (k / 10);
      P.point(m + h * Math.cos(u) * (a > b ? 1 : -1), YC + 16 + 0.7 * h * Math.sin(u), 0.9, "rose", 0.012 * k);
    }
  });
  P.etape("carillon");
  P.disque(apres(0), YC + 9, 2.6, { d: 0.9, r: 0.7, c: "rose" });
  P.ligne(apres(0) + 1, YC + 11, apres(0) - 2, YC + 16, { pas: 1, r: 0.9, c: "rose" });
  P.texte(180, 192, "1,5 × 10⁸ km", { police: "titre", taille: 30, c: "rose" });
};
// Les huit bonds s'allument tour à tour ; le Soleil luit.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose" && p.y > YC + 14, vies.tour(CENTRES, { v: 4, ampl: 1.8 })],
  [(p) => p.x < 72 && p.e > 0, vies.respire(42, 46, { ampl: 0.03, v: 1.4 })],
);
