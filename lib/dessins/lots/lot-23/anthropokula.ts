/* 1a541b18-55e9-4137-96ea-b8e7d48b80aa — Comment se nomme le système d'échange cérémoniel décrit par Malinowski entre les îles Trobriand et les archipels voisins du Massim, où colliers de coquillages rouges (soulava) et bracelets blancs (mwali) circulent en sens opposés selon un circuit fixe ? → Le kula. Un anneau d'îles : les colliers rouges en font le tour dans le sens des aiguilles d'une montre, par l'extérieur, et les bracelets blancs en sens inverse, par l'intérieur. */
import { forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "anthropokula";
const CX = 180, CY = 120;
const R_COLLIERS = 98, R_ILES = 72, R_BRACELETS = 44;
// Des îles de tailles inégales, en anneau : un schéma, pas un compte.
const ILES: [number, number, number, number][] = [
  [-1.45, 13, 8, 0.3], [-0.55, 9, 6, -0.6], [0.35, 15, 7, 1.1], [1.3, 10, 7, 0.2],
  [2.15, 14, 9, -0.4], [3.05, 8, 5, 0.9], [3.95, 12, 7, 0.1], [4.85, 9, 6, -0.8],
];
const sur = (R: number, a: number): [number, number] => [CX + R * Math.cos(a), CY + R * Math.sin(a)];
const SIX = Array.from({ length: 6 }, (_, k) => -Math.PI / 2 + (k * Math.PI) / 3);

/** Un collier : une boucle de perles et son pendentif. */
function collier(P: Pinceau, x: number, y: number) {
  for (let k = 0; k < 14; k++) {
    const a = (k * Math.PI) / 7;
    P.point(x + 7.5 * Math.cos(a), y - 1.5 + 7.5 * Math.sin(a), 1.35, "rouge", 0.01 * k);
  }
  P.bille(x, y + 9, 2.8, "rouge", 0.15);
}
/** Un bracelet : un anneau épais de coquillage, blanc, cerné de gris. */
function bracelet(P: Pinceau, x: number, y: number) {
  P.cercle(x, y, 6.5, { pas: 1.3, r: 0.6, c: "gris" });
  P.cercle(x, y, 3.2, { pas: 1.2, r: 0.55, c: "gris" });
  P.semer((px, py) => { const d = Math.hypot(px - x, py - y); return d > 3.8 && d < 5.9; }, [x - 6, y - 6, x + 6, y + 6], { d: 1.6, r: 0.45, c: "pale" });
}
/** Une pointe de flèche sur le cercle R, à l'angle a, tournée dans le sens s (+1 : sens des aiguilles d'une montre). */
function fleche(P: Pinceau, R: number, a: number, s: number, c: Couleur) {
  const [x, y] = sur(R, a);
  const [tx, ty] = [-Math.sin(a) * s, Math.cos(a) * s];
  const [nx, ny] = [Math.cos(a), Math.sin(a)];
  for (const k of [-1, 1]) P.ligne(x, y, x - 8 * tx + 5 * k * nx, y - 8 * ty + 5 * k * ny, { pas: 1, r: 1, c });
}

export const dessin: Dessin = (P) => {
  // Le décor : les deux routes de mer.
  P.cercle(CX, CY, R_COLLIERS, { pas: 3, r: 0.75, c: "pale" });
  P.cercle(CX, CY, R_BRACELETS, { pas: 3, r: 0.75, c: "pale" });
  // Les îles, en anneau.
  P.etape("souffle");
  for (const [a, rx, ry, rot] of ILES) {
    const [x, y] = sur(R_ILES, a);
    const [c, s] = [Math.cos(rot), Math.sin(rot)];
    const dedans = (px: number, py: number) => {
      const [u, v] = [(px - x) * c + (py - y) * s, -(px - x) * s + (py - y) * c];
      return (u / rx) ** 2 + (v / ry) ** 2 <= 1;
    };
    forme(P, dedans, [x - rx, y - rx, x + rx, y + rx], "vert", { d: 1.3, r: 0.65, fond: 0.35 });
  }
  // Les colliers rouges, par l'extérieur, dans le sens des aiguilles d'une montre.
  P.etape("goutte");
  SIX.forEach((a) => collier(P, ...sur(R_COLLIERS, a)));
  SIX.forEach((a) => fleche(P, R_COLLIERS, a + Math.PI / 6, 1, "rouge"));
  // Les bracelets blancs, par l'intérieur, en sens inverse.
  P.etape("goutte");
  SIX.forEach((a) => bracelet(P, ...sur(R_BRACELETS, a + Math.PI / 6)));
  SIX.forEach((a) => fleche(P, R_BRACELETS, a, -1, "gris"));
  // Le nom de l'anneau.
  P.etape("carillon");
  P.texte(CX, CY + 2, "kula", { police: "titre", taille: 26, c: "rose" });
};

// Les deux anneaux tournent, chacun dans son sens : les colliers comme les aiguilles, les bracelets à rebours.
const rayon = (p: { x: number; y: number }) => Math.hypot(p.x - CX, p.y - CY);
export const vie: Vie = vies.selon(
  [(p) => p.e === 2 && rayon(p) > R_COLLIERS - 16, vies.tourne(CX, CY, { v: 0.12 })],
  [(p) => p.e === 3 && rayon(p) < R_BRACELETS + 12, vies.tourne(CX, CY, { v: -0.12 })],
);
