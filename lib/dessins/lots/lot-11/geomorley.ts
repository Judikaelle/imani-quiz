/* f587cc0e-0275-4bf9-9aea-be8447f695e2 — Quel théorème de géométrie, découvert à la fin du XIXe siècle, énonce que les points d'intersection des trisectrices adjacentes des angles d'un triangle quelconque forment toujours un triangle équilatéral ? → Le théorème de Morley. Un triangle quelconque dont chaque angle se coupe en trois ; là où les trisectrices voisines se croisent naît un petit triangle équilatéral rose. */
import { aplat, lueur, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geomorley";

type Pt2 = [number, number];
// Le triangle quelconque : A en haut, B et C en bas.
const A: Pt2 = [110, 22], B: Pt2 = [30, 205], C: Pt2 = [330, 205];
const angle = (P: Pt2, Q: Pt2) => Math.atan2(Q[1] - P[1], Q[0] - P[0]);
// La direction issue de V, à la fraction f de l'angle qui va de V→U à V→W.
const direction = (V: Pt2, U: Pt2, W: Pt2, f: number): Pt2 => {
  const a = angle(V, U);
  let d = angle(V, W) - a;
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  return [Math.cos(a + f * d), Math.sin(a + f * d)];
};
const croise = (P: Pt2, d: Pt2, Q: Pt2, e: Pt2): Pt2 => {
  const s = ((Q[0] - P[0]) * e[1] - (Q[1] - P[1]) * e[0]) / (d[0] * e[1] - d[1] * e[0]);
  return [P[0] + s * d[0], P[1] + s * d[1]];
};
// Le point de Morley du côté UW : la trisectrice de U voisine de UW croise celle de W voisine de WU.
const morley = (U: Pt2, W: Pt2, X: Pt2): Pt2 => croise(U, direction(U, W, X, 1 / 3), W, direction(W, U, X, 1 / 3));
const MAB = morley(A, B, C), MBC = morley(B, C, A), MCA = morley(C, A, B);
const MORLEY: Pt2[] = [MAB, MBC, MCA];
const G: Pt2 = [(MAB[0] + MBC[0] + MCA[0]) / 3, (MAB[1] + MBC[1] + MCA[1]) / 3];
// Chaque sommet, ses deux voisins, et les deux points de Morley où vont ses trisectrices.
const SOMMETS: [Pt2, Pt2, Pt2, Pt2, Pt2][] = [
  [A, B, C, MAB, MCA],
  [B, C, A, MBC, MAB],
  [C, A, B, MCA, MBC],
];

export const dessin: Dessin = (P) => {
  // Le triangle quelconque.
  P.etape("souffle");
  P.trace([A, B, C], { ferme: true, pas: 1.8, r: 0.9, c: "encre", t0: 0, t1: 0.3 });
  // Chaque angle coupé en trois : un arc, et deux trisectrices qui filent vers l'intérieur.
  SOMMETS.forEach(([V, U, W, M1, M2]) => {
    P.etape("goutte");
    for (let j = 0; j <= 24; j++) {
      const [dx, dy] = direction(V, U, W, j / 24);
      P.point(V[0] + 24 * dx, V[1] + 24 * dy, 0.7, "gris", 0.1 * (j / 24));
    }
    for (const M of [M1, M2]) P.ligne(V[0], V[1], M[0], M[1], { pas: 2.2, r: 0.75, c: "gris", t0: 0.05, t1: 0.3 });
  });
  // Là où les trisectrices voisines se croisent : un triangle équilatéral.
  P.etape("carillon");
  P.trace(MORLEY, { ferme: true, pas: 1.4, r: 0.9, c: "rose", t0: 0, t1: 0.2 });
  aplat(P, MORLEY, "rose", { fond: 0.35, bord: 3, d: 1.3, r: 0.6 });
  P.texte(268, 70, "Morley", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// Le petit triangle respire, toujours équilatéral, et une lueur en fait le tour.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const s = 0.06 * Math.sin(t * 2.2);
  return [(p.x - G[0]) * s, (p.y - G[1]) * s, lueur(p, G[0], G[1], t, 0.3, 0.6), 1];
};
