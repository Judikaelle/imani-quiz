/* df7e4167-4bea-4667-898e-7f73aab984cd — Quel est le plus grand satellite naturel de Jupiter, aussi la plus grande lune du Système solaire ? → Ganymède. Mercure et Ganymède posés côte à côte, à la même échelle (4 879 km et 5 268 km de diamètre) : la lune dépasse la planète, et un trait à hauteur de son sommet le fait voir. */
import { dist, sphere, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "luneganymede";
const SOL = 188;
// Les rayons à l'échelle : 5 268 km pour Ganymède, 4 879 km pour Mercure.
const RG = 76, RM = (RG * 4879) / 5268;
const MX = 24 + RM, GX = 335 - RG;
const MY = SOL - RM, GY = SOL - RG;
// Quelques cratères sur Mercure.
const CRATERES = [[-28, -22, 9], [18, -36, 6], [26, 14, 11], [-14, 30, 7], [-40, 12, 5]] as const;
export const dessin: Dessin = (P) => {
  // Le décor : le sol commun, d'où l'on compare les hauteurs.
  P.ligne(18, SOL + 2, 342, SOL + 2, { pas: 3.4, r: 0.6, c: "pale" });
  // Mercure, la planète.
  P.etape("souffle");
  sphere(P, MX, MY, RM, "gris", "encre");
  for (const [dx, dy, r] of CRATERES) P.cercle(MX + dx, MY + dy, r, { pas: 2, r: 0.6, c: "encre", t0: 0.35, t1: 0.35 });
  P.texte(MX, SOL + 20, "Mercure", { police: "sans", gras: true, taille: 15, c: "gris" });
  // Ganymède, la lune : plus grande, et un trait à hauteur de son sommet passe au-dessus de Mercure.
  P.etape("carillon");
  sphere(P, GX, GY, RG, "rose", "violet");
  P.ligne(MX - RM * 0.6, SOL - 2 * RG, GX, SOL - 2 * RG, { pas: 3.2, r: 0.75, c: "rose", t0: 0.3, t1: 0.5 });
  P.texte(GX, SOL + 20, "Ganymède", { police: "sans", gras: true, taille: 16, c: "rose" });
};
// Chacune tourne lentement sur elle-même.
export const vie: Vie = vies.selon(
  [(p) => p.e === 1 && dist(p.x, p.y, MX, MY) <= RM + 1, vies.tourne(MX, MY, { v: 0.06 })],
  [(p) => p.e === 2 && p.y > SOL - 2 * RG + 0.5, vies.tourne(GX, GY, { v: 0.05 })],
);
