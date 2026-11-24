/* 9dc1bad7-4a13-4b45-987d-6210217a7124 — Que désigne l'effet Dunning-Kruger ? → Les personnes les moins compétentes dans un domaine ont tendance à surestimer leur compétence. Deux colonnes côte à côte : le niveau réel, courte, puis le niveau qu'on se prête, bien plus haute, qui se dresse en dernier. */
import { aplat, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "psydunning";
const BAS = 196, LARG = 56;
const XR = 120, HR = 34; // le niveau réel
const XP = 240, HP = 150; // le niveau perçu
const colonne = (P: Parameters<Dessin>[0], x: number, h: number, c: "encre" | "rose") =>
  aplat(P, rect(x - LARG / 2, BAS - h, x + LARG / 2, BAS), c, { d: 1.4, r: 0.75, fond: 0.35, bord: 2.6, t: (_x, y) => (0.35 * (BAS - y)) / h });
export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(40, BAS + 3, 320, BAS + 3, { pas: 3.4, r: 0.6, c: "pale" });
  // Le niveau réel : bas.
  P.etape("goutte");
  colonne(P, XR, HR, "encre");
  P.texte(XR, BAS + 22, "niveau réel", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Sa hauteur, reportée à côté : l'écart se mesure.
  P.etape("goutte");
  P.ligne(XR + LARG / 2 + 6, BAS - HR, XP + LARG / 2, BAS - HR, { pas: 4, r: 0.8, c: "gris", t0: 0, t1: 0.25 });
  // Le niveau qu'on se prête : il se dresse, bien plus haut.
  P.etape("carillon");
  colonne(P, XP, HP, "rose");
  P.texte(XP, BAS + 22, "niveau perçu", { police: "sans", gras: true, taille: 14, c: "rose" });
};
// La colonne perçue se gonfle et retombe, depuis le sol ; le réel ne bouge pas.
export const vie: Vie = (p, _i, t) => (p.c === "rose" ? [0, -(BAS - p.y) * 0.05 * (1 + Math.sin(t * 1.3)), 1, 1] : [0, 0, 1, 1]);
