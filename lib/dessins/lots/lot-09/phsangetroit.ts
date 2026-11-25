/* d74c443f-066d-4d54-90c7-36585aaeea13 — Quelle est la plage normale du pH sanguin chez l'être humain ? → 7,35 à 7,45. Une règle de pH de 0 à 14, le 7 neutre marqué : la plage du sang n'y est qu'un trait juste à droite du 7 ; une loupe l'agrandit, de 7 à 7,8, pour la lire. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "phsangetroit";
// La grande règle : 0 à 14 sur x 20–340.
const GX = (v: number) => 20 + (v * 320) / 14;
const GY = 70;
// La loupe : 7 à 7,8 sur x 20–340.
const LX = (v: number) => 20 + (v - 7) * 400;
const LY = 176;
export const dessin: Dessin = (P) => {
  // Le décor : la règle de 0 à 14, une graduation par unité.
  P.ligne(GX(0), GY, GX(14), GY, { pas: 2.6, r: 0.7, c: "gris" });
  for (let v = 0; v <= 14; v++) P.ligne(GX(v), GY - 4, GX(v), GY + 4, { pas: 2, r: 0.7, c: "gris" });
  P.texte(GX(0), GY + 16, "0", { police: "sans", gras: true, taille: 13, c: "gris" });
  P.texte(GX(14), GY + 16, "14", { police: "sans", gras: true, taille: 13, c: "gris" });
  // Le 7 neutre.
  P.etape("goutte");
  P.ligne(GX(7), GY - 12, GX(7), GY + 8, { pas: 1.6, r: 0.9, c: "encre" });
  P.texte(GX(7), GY - 22, "7", { police: "sans", gras: true, taille: 15, c: "encre" });
  // La plage du sang, sur la grande règle : un trait, à peine plus large qu'un point.
  P.etape("goutte");
  for (let y = GY - 9; y <= GY + 9; y += 1.3) P.point((GX(7.35) + GX(7.45)) / 2, y, 1.15, "rose");
  // La loupe : deux traits qui s'écartent vers la règle agrandie.
  P.etape("souffle");
  P.ligne(GX(7), GY + 12, LX(7), LY - 12, { pas: 4, r: 0.6, c: "gris" });
  P.ligne(GX(7.8), GY + 12, LX(7.8), LY - 12, { pas: 4, r: 0.6, c: "gris" });
  P.ligne(LX(7), LY, LX(7.8), LY, { pas: 2.6, r: 0.7, c: "gris" });
  for (let k = 0; k <= 16; k++) {
    const h = k % 2 ? 2.5 : 4.5;
    P.ligne(LX(7 + k * 0.05), LY - h, LX(7 + k * 0.05), LY + h, { pas: 1.6, r: 0.6, c: "gris" });
  }
  P.ligne(LX(7), LY - 12, LX(7), LY + 8, { pas: 1.6, r: 0.9, c: "encre" });
  P.texte(LX(7) + 2, LY + 18, "7", { police: "sans", gras: true, taille: 15, c: "encre" });
  // La plage du sang, lisible enfin : de 7,35 à 7,45.
  P.etape("carillon");
  P.semer((x, y) => x >= LX(7.35) && x <= LX(7.45) && Math.abs(y - LY) <= 11, [LX(7.35), LY - 11, LX(7.45), LY + 11], {
    d: 1.5,
    r: 0.8,
    c: "rose",
    proba: (x, y) => (Math.min(x - LX(7.35), LX(7.45) - x, 11 - Math.abs(y - LY)) < 2 ? 1 : 0.45),
  });
  P.texte(LX(7.4), LY + 26, "7,35 à 7,45", { police: "sans", gras: true, taille: 16, c: "rose" });
};
// La plage du sang bat, comme le pouls : petit, net, régulier.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const pouls = Math.exp(-((((t * 1.2) % 1) - 0.1) ** 2) / 0.004);
  if (p.y < 120) return [0, 0, 1 + 0.5 * pouls, 1];
  const s = 0.08 * pouls;
  return [(p.x - LX(7.4)) * s, (p.y - LY) * s, 1, 1];
};
