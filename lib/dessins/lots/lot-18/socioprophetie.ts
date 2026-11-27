/* ca924eae-4913-4998-90c5-356756903cee — Quel concept sociologique, nommé ainsi en 1948 par un sociologue américain, désigne le fait qu'une prédiction, même fausse à l'origine, finit par se réaliser parce qu'on y a cru et agi en conséquence ? → La prophétie autoréalisatrice. La rumeur « faillite ? » court dans la file, qui s'allonge devant la banque, chacun repartant avec sa pièce — et la porte se barre : la faillite est là. */
import { aplat, rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "socioprophetie";

const SOL = 176;
const COLONNES = [224, 252, 288, 316];
const PORTE = rect(262, 118, 278, 160);
// La file : de la porte vers la gauche.
const FILE = [196, 170, 144, 118, 92, 66, 40];
const BULLE = { x: 108, y: 44, rx: 64, ry: 22 };

/** Une personne debout, ses pieds en (x, pied), une pièce à la main. */
function personne(P: Pinceau, x: number, pied: number) {
  P.bille(x, pied - 31, 4.6, "gris", 0);
  const dx = (px: number) => Math.abs(px - x);
  P.semer((px, py) => py >= pied - 25 && py <= pied && (py < pied - 11 ? dx(px) <= 6 : dx(px) <= 4.4 && dx(px) >= 1), [x - 7, pied - 25, x + 7, pied], { d: 1.15, r: 0.72, c: "gris" });
  P.disque(x - 9, pied - 15, 3.2, { d: 0.9, r: 0.6, c: "jaune", t: () => 0.08 });
}

export const dessin: Dessin = (P) => {
  // Le décor : le trottoir.
  P.ligne(20, SOL, 340, SOL, { pas: 3.4, r: 0.6, c: "pale" });
  // La banque : fronton, entablement, colonnes, marches, porte.
  P.etape("souffle");
  aplat(P, [[206, 62], [270, 28], [334, 62]], "encre", { d: 1.5, fond: 0.15, bord: 2 });
  P.trace(rect(206, 64, 334, 76), { ferme: true, pas: 1.6, r: 0.75, c: "encre" });
  for (const x of COLONNES) aplat(P, rect(x - 5, 78, x + 5, 158), "encre", { d: 1.4, fond: 0.18, bord: 1.4 });
  aplat(P, rect(204, 160, 336, 167), "encre", { d: 1.4, fond: 0.2, bord: 1.4 });
  aplat(P, rect(198, 168, 342, 175), "encre", { d: 1.4, fond: 0.2, bord: 1.4 });
  P.trace(PORTE, { ferme: true, pas: 1.6, r: 0.7, c: "encre" });
  // La rumeur, fausse au départ.
  P.etape("faux");
  P.semer((x, y) => {
    const q = ((x - BULLE.x) / BULLE.rx) ** 2 + ((y - BULLE.y) / BULLE.ry) ** 2;
    return q <= 1 && q > 0.8;
  }, [BULLE.x - BULLE.rx, BULLE.y - BULLE.ry, BULLE.x + BULLE.rx, BULLE.y + BULLE.ry], { d: 1.1, r: 0.6, c: "gris" });
  P.trace([[120, 65], [134, 92], [140, 64]], { pas: 1.3, r: 0.6, c: "gris" });
  P.texte(BULLE.x, BULLE.y + 1, "faillite ?", { police: "sans", gras: true, taille: 17, c: "gris" });
  // La file s'allonge : chacun vient retirer son argent.
  FILE.forEach((x) => {
    P.etape("tic");
    personne(P, x, SOL);
  });
  // La porte se barre : la rumeur est devenue vraie.
  P.etape("carillon");
  const [[x0, y0], , [x1, y1]] = PORTE;
  P.ligne(x0 - 3, y0 - 2, x1 + 3, y1 + 1, { pas: 1.2, r: 1.05, c: "rose", t0: 0, t1: 0.15 });
  P.ligne(x1 + 3, y0 - 2, x0 - 3, y1 + 1, { pas: 1.2, r: 1.05, c: "rose", t0: 0.1, t1: 0.25 });
  P.texte(270, 200, "faillite", { police: "sans", gras: true, taille: 20, c: "rose" });
};

// La file piétine, chacun à son rythme ; la rumeur enfle et désenfle.
export const vie: Vie = vies.selon(
  [(p) => p.e >= 3 && p.e <= 9, (p, _i, t) => [0.9 * Math.sin(t * 2.3 + p.e * 1.9), 0.6 * Math.sin(t * 3.1 + p.e * 2.7), 1, 1]],
  [(p) => p.e === 2, vies.respire(BULLE.x, BULLE.y, { ampl: 0.04, v: 2 })],
);
