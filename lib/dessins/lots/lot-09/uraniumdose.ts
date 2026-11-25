/* dcce85e2-4d87-4af6-b4bc-7913a15c6125 — Pour le combustible des réacteurs nucléaires civils à eau légère, à quel taux d'uranium-235 l'uranium est-il typiquement enrichi, contre environ 0,7 % dans l'uranium naturel ? → Entre 3 et 5 %. Deux rubans de mille atomes, en colonnes de dix (une colonne = 1 %) : l'uranium naturel n'en a que 7 d'uranium-235, le combustible en a 30, puis jusqu'à 50. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "uraniumdose";
const X0 = 22, PAS = 3.2, HAUT = 66, BAS = 156;
const place = (y0: number, col: number, r: number): [number, number] => [X0 + col * PAS, y0 + r * PAS];
export const dessin: Dessin = (P) => {
  // Le décor : deux fois mille atomes d'uranium-238, pâles.
  for (const y0 of [HAUT, BAS]) for (let c = 0; c < 100; c++) for (let r = 0; r < 10; r++) P.point(...place(y0, c, r), 1, "pale");
  // L'uranium naturel : sept atomes sur mille, 0,7 %.
  P.etape("goutte");
  for (let r = 0; r < 7; r++) P.point(...place(HAUT, 0, r), 1.7, "rose", r * 0.03);
  P.texte(X0 - 1, HAUT - 16, "0,7 %", { aligne: "left", police: "sans", gras: true, taille: 17, c: "gris" });
  // Le combustible : trois colonnes, trente sur mille.
  for (let c = 0; c < 3; c++) {
    P.etape("tic");
    for (let r = 0; r < 10; r++) P.point(...place(BAS, c, r), 1.7, "rose", r * 0.012);
  }
  // Puis jusqu'à cinq colonnes : cinquante sur mille.
  P.etape("carillon");
  for (let c = 3; c < 5; c++) for (let r = 0; r < 10; r++) P.point(...place(BAS, c, r), 1.2, "rose", (c - 3) * 0.1 + r * 0.012);
  P.texte(X0 - 1, BAS - 16, "3 à 5 %", { aligne: "left", police: "sans", gras: true, taille: 17, c: "rose" });
};
// Les atomes d'uranium-235 s'allument, colonne après colonne, comme une pile qui chauffe.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const col = Math.round((p.x - X0) / PAS);
  const u = (t * 1.6 - col * 0.35) % 2.4;
  return [0, 0, 1 + 0.45 * Math.exp(-((u - 0.4) ** 2) / 0.06), 1];
};
