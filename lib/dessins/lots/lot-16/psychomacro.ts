/* 30003f8d-b7e4-4ff4-96c2-ea7bc303c0de — Dans la théorie bio-écologique d'Urie Bronfenbrenner, comment appelle-t-on l'ensemble des valeurs, des idéologies et des schémas directeurs d'une société (systèmes économiques, éducatifs, lois) qui influencent le développement d'un individu ? → Le macrosystème. Quatre cercles emboîtés autour d'un enfant — micro, méso, exo, macro — ; le plus grand, celui de toute la société, se pose en dernier, en rose. */
import { anneau, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "psychomacro";

const CX = 180, CY = 120;
// Du microsystème au macrosystème : chaque cercle enveloppe le précédent.
const CERCLES: [number, number][] = [
  [42, 28],
  [80, 50],
  [118, 72],
  [160, 100],
];

export const dessin: Dessin = (P) => {
  // L'enfant, au centre de tout.
  P.etape("goutte");
  P.bille(CX, CY - 12, 5.5, "encre", 0);
  P.semer((x, y) => y >= CY - 5 && y <= CY + 16 && Math.abs(x - CX) <= (y < CY + 6 ? 5.5 : 4.5) && !(y > CY + 6 && Math.abs(x - CX) < 1.2), [CX - 6, CY - 5, CX + 6, CY + 16], {
    d: 1.1,
    r: 0.75,
    c: "encre",
    t0: 0.05,
    t1: 0.15,
  });
  // Micro, méso, exo : trois cercles gris, de plus en plus larges ; puis le macrosystème, qui les enveloppe tous.
  CERCLES.forEach(([rx, ry], k) => {
    const macro = k === 3;
    P.etape(macro ? "carillon" : "goutte");
    anneau(P, CX, CY, rx, ry, macro ? 6 : 3.2, macro ? "rose" : "gris", { d: macro ? 1.4 : 1.3, r: macro ? 0.75 : 0.65 });
    if (k === 0) P.texte(CX, CY + 39, "micro", { police: "sans", gras: true, taille: 12, c: "gris" });
    if (macro) P.texte(CX, CY + 83, "macro", { police: "sans", gras: true, taille: 15, c: "rose" });
  });
};

// Une lueur fait le tour du grand cercle, celui de toute la société ; les cercles du dedans respirent.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", vies.lueur(CX, CY, { v: 0.18, ampl: 0.8 })],
  [(p) => p.c === "gris", vies.respire(CX, CY, { ampl: 0.018, v: 1.4 })],
);
