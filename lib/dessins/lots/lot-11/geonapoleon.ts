/* 72e9fe67-10da-4c55-bee0-79b17e22b04e — Quel théorème de géométrie énonce que les centres des triangles équilatéraux construits extérieurement sur les côtés d'un triangle quelconque forment eux-mêmes un triangle équilatéral ? → Le théorème de Napoléon. Un triangle quelconque ; un triangle équilatéral pousse sur chacun de ses côtés, leurs trois centres s'allument, et les relier donne un triangle équilatéral rose. */
import { aplat, lueur, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geonapoleon";

type Pt2 = [number, number];
// Le triangle quelconque, aux angles loin de 60° (100°, 50°, 30°) : sinon les trois triangles extérieurs se fondent en un seul grand.
const A: Pt2 = [165, 58], B: Pt2 = [126, 105], C: Pt2 = [245, 105];
const H = Math.sqrt(3) / 2;
// Sur chaque côté, le triangle équilatéral tourné vers l'extérieur, et son centre.
const EXTERIEURS = ([[A, B, C], [B, C, A], [C, A, B]] as const).map(([P, Q, R]) => {
  const [mx, my] = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
  let [nx, ny] = [-(Q[1] - P[1]), Q[0] - P[0]];
  if ((R[0] - mx) * nx + (R[1] - my) * ny > 0) [nx, ny] = [-nx, -ny];
  const sommet: Pt2 = [mx + nx * H, my + ny * H];
  const centre: Pt2 = [(P[0] + Q[0] + sommet[0]) / 3, (P[1] + Q[1] + sommet[1]) / 3];
  return { tri: [P, Q, sommet] as Pt2[], centre };
});
const CENTRES = EXTERIEURS.map((e) => e.centre);
const G: Pt2 = [(CENTRES[0][0] + CENTRES[1][0] + CENTRES[2][0]) / 3, (CENTRES[0][1] + CENTRES[1][1] + CENTRES[2][1]) / 3];

export const dessin: Dessin = (P) => {
  // Le triangle quelconque.
  P.etape("souffle");
  P.trace([A, B, C], { ferme: true, pas: 1.8, r: 0.9, c: "encre", t0: 0, t1: 0.3 });
  aplat(P, [A, B, C], "encre", { fond: 0.1, bord: 2, r: 0.55 });
  // Un triangle équilatéral sur chaque côté, vers l'extérieur.
  EXTERIEURS.forEach(({ tri }) => {
    P.etape("goutte");
    P.trace([tri[0], tri[2], tri[1]], { pas: 2, r: 0.8, c: "bleu", t0: 0, t1: 0.25 });
    aplat(P, tri, "bleu", { fond: 0.08, bord: 2, r: 0.5 });
  });
  // Leurs trois centres.
  CENTRES.forEach((c) => {
    P.etape("tic");
    P.bille(c[0], c[1], 4.5, "rose", 0);
  });
  // Reliés : un triangle équilatéral.
  P.etape("carillon");
  P.trace(CENTRES, { ferme: true, pas: 1.8, r: 1, c: "rose", t0: 0, t1: 0.35 });
  P.texte(300, 214, "Napoléon", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Le triangle rose respire autour de son centre, toujours équilatéral, et une lueur en fait le tour.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const s = 0.035 * Math.sin(t * 2);
  return [(p.x - G[0]) * s, (p.y - G[1]) * s, lueur(p, G[0], G[1], t, 0.3, 0.7), 1];
};
