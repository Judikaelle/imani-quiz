/* 52c69b0a-2ff1-409a-91af-011597b1ea2d — Combien de domaines du vivant la classification de Carl Woese (1990) distingue-t-elle ? → 3 (Bactéries, Archées, Eucaryotes). L'arbre du vivant se partage en trois branches, une cellule au bout de chacune : deux procaryotes sans noyau (bactéries, archées), puis un eucaryote avec son noyau — trois domaines. */
import { dist, forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "vivantdomaines";
const RACINE: [number, number] = [150, 222];
const NOEUD: [number, number] = [150, 168];
const NOEUD2: [number, number] = [214, 128];
// Le bout de chaque branche : bactéries, archées, eucaryotes.
const BOUTS: [number, number][] = [[70, 72], [178, 72], [282, 72]];
export const dessin: Dessin = (P) => {
  // Le tronc commun.
  P.etape("souffle");
  P.trace([RACINE, NOEUD], { pas: 2, r: 1.3, c: "encre", t0: 0, t1: 0.3 });
  // Les bactéries : une branche, une cellule en bâtonnet, sans noyau.
  P.etape("goutte");
  P.trace([NOEUD, [112, 128], [BOUTS[0][0], BOUTS[0][1] + 18]], { pas: 2, r: 1.1, c: "encre", t0: 0, t1: 0.3 });
  const [bx, by] = BOUTS[0];
  forme(P, (x, y) => dist(x, y, bx - 10, by) < 9 || dist(x, y, bx + 10, by) < 9 || (Math.abs(x - bx) < 10 && Math.abs(y - by) < 9), [bx - 20, by - 10, bx + 20, by + 10], "encre", { d: 1.3, fond: 0.18 });
  // Les archées : l'autre branche se divise ; une cellule ronde, sans noyau non plus.
  P.etape("goutte");
  P.trace([NOEUD, NOEUD2], { pas: 2, r: 1.15, c: "encre", t0: 0, t1: 0.15 });
  P.trace([NOEUD2, [196, 104], [BOUTS[1][0], BOUTS[1][1] + 17]], { pas: 2, r: 1.0, c: "encre", t0: 0.15, t1: 0.3 });
  const [ax, ay] = BOUTS[1];
  forme(P, (x, y) => ((x - ax) / 15) ** 2 + ((y - ay) / 12) ** 2 <= 1, [ax - 15, ay - 12, ax + 15, ay + 12], "encre", { d: 1.3, fond: 0.18 });
  P.trace([[bx - 22, 46], [bx - 22, 40], [ax + 18, 40], [ax + 18, 46]], { pas: 2.4, r: 0.7, c: "gris" });
  P.texte((bx + ax) / 2, 28, "procaryotes", { police: "sans", gras: true, taille: 13, c: "gris" });
  // Les eucaryotes : une grande cellule, avec son noyau. Trois domaines.
  P.etape("carillon");
  P.trace([NOEUD2, [252, 102], [BOUTS[2][0], BOUTS[2][1] + 24]], { pas: 2, r: 1.0, c: "encre", t0: 0, t1: 0.2 });
  const [ex, ey] = BOUTS[2];
  forme(P, (x, y) => ((x - ex) / 26) ** 2 + ((y - ey) / 21) ** 2 <= 1, [ex - 26, ey - 21, ex + 26, ey + 21], "encre", { d: 1.4, fond: 0.12 });
  P.disque(ex + 4, ey - 2, 7.5, { d: 1.1, r: 0.8, c: "violet" });
  P.texte(ex, 28, "eucaryotes", { police: "sans", gras: true, taille: 13, c: "gris" });
  P.texte(262, 190, "3", { police: "titre", taille: 46, c: "rose" });
};
// Les trois cellules palpitent tour à tour, au bout de leur branche.
export const vie: Vie = vies.tour(BOUTS, { filtre: (p) => p.y < 96 && p.e > 1, v: 1.5, ampl: 1.45 });
