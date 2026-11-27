/* 0790f8e6-8b1a-4a95-817d-ff1c149fe3da — Quel est le plus haut sommet d'Europe, culminant à environ 5 642 mètres dans le Caucase russe ? → Le mont Elbrouz. Le mont Blanc, puis le niveau de son sommet tiré jusqu'à l'Elbrouz, volcan à deux têtes dessiné à la même échelle : tout ce qui dépasse la ligne, plus de 800 m, s'allume en rose. */
import { distBord, dansPoly, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "montelbrouz";

// Une seule échelle des hauteurs pour les deux sommets : le niveau de la mer en bas.
const SOL = 212, ELBROUZ = 5642, MONT_BLANC = 4806;
const K = 180 / ELBROUZ;
const yDe = (h: number) => SOL - h * K;
const LIGNE = yDe(MONT_BLANC);
if (ELBROUZ - MONT_BLANC <= 800) throw new Error("montelbrouz : l'écart doit dépasser 800 m");

// Les silhouettes, en (x, altitude) : le massif du mont Blanc, et l'Elbrouz avec ses deux cônes (l'ouest, le plus haut, à gauche).
const enY = (pts: [number, number][]): [number, number][] => pts.map(([x, h]) => [x, yDe(h)]);
const BLANC = enY([
  [22, 0], [34, 900], [46, 1900], [56, 2500], [62, 2900], [70, 3500], [78, 3800], [86, 4300], [94, 4650], [100, MONT_BLANC],
  [108, 4600], [114, 4465], [122, 4250], [128, 4000], [136, 3700], [144, 3300], [152, 2600], [162, 1700], [172, 700], [180, 0],
]);
const ELB = enY([
  [186, 0], [200, 1400], [214, 2800], [226, 3900], [236, 4800], [244, 5350], [252, ELBROUZ], [258, 5500], [264, 5420],
  [270, 5480], [276, 5621], [284, 5380], [294, 4700], [308, 3600], [322, 2400], [336, 1100], [346, 0],
]);

/** Un massif, entre deux hauteurs : serré au bord, clairsemé dedans, plus gros à l'ombre (à droite de la crête). */
function massif(P: Pinceau, pts: [number, number][], crete: number, c: Couleur, yHaut: number, yBas: number) {
  P.semer((x, y) => y >= yHaut && y <= yBas && dansPoly(x, y, pts), [pts[0][0], yHaut, pts[pts.length - 1][0], yBas], {
    d: 1.55,
    r: (x) => (x > crete ? 0.82 : 0.6),
    c,
    proba: (x, y) => 0.22 + 0.78 * Math.exp(-distBord(x, y, pts) / 3),
    t: (_x, y) => (0.3 * (yBas - y)) / Math.max(1, yBas - yHaut),
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : le niveau de la mer.
  P.ligne(16, SOL + 1, 344, SOL + 1, { pas: 3.4, r: 0.6, c: "pale" });
  // Le mont Blanc.
  P.etape("souffle");
  massif(P, BLANC, 100, "gris", 0, SOL);
  P.texte(101, 228, "mont Blanc", { police: "sans", gras: true, taille: 14, c: "gris" });
  // Le niveau de son sommet, tiré jusqu'au Caucase.
  P.etape("goutte");
  P.ligne(104, LIGNE, 340, LIGNE, { pas: 4, r: 0.75, c: "gris", t0: 0, t1: 0.3 });
  // L'Elbrouz, jusqu'à cette ligne.
  P.etape("souffle");
  massif(P, ELB, 264, "encre", LIGNE, SOL);
  // Et ce qui la dépasse : la réponse.
  P.etape("carillon");
  massif(P, ELB, 264, "rose", 0, LIGNE - 1);
  P.texte(264, 17, "5 642 m", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// La tête de l'Elbrouz se hausse un peu au-dessus de la ligne, puis redescend : ce qui dépasse, on le voit.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const u = (LIGNE - p.y) / (LIGNE - yDe(ELBROUZ));
  return [0, -2.4 * u * (0.5 + 0.5 * Math.sin(t * 1.4)), 1, 1];
};
