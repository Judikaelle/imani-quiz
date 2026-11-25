/* 82b07f43-2b55-4063-93c9-84130998601d — Quel théorème de géométrie permet de calculer l'aire d'un polygone dont tous les sommets sont des points d'un réseau régulier, uniquement à partir du nombre de points intérieurs et de points sur le bord ? → Le théorème de Pick. Un polygone posé sur un réseau de points : ses 14 points du bord s'allument un à un, puis ses 10 points intérieurs, et la formule en donne l'aire, 10 + 14/2 − 1 = 16. */
import { dansPoly, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geopick";

// Le réseau : 12 colonnes, 7 rangs, de 28 en 28.
const PAS = 28, X0 = 26, Y0 = 16, COLS = 12, RANGS = 7;
const ecran = ([u, v]: [number, number]): [number, number] => [X0 + u * PAS, Y0 + v * PAS];
// Le polygone, en coordonnées du réseau (creusé en (5, 3)).
const SOMMETS: [number, number][] = [[2, 1], [6, 1], [9, 4], [7, 5], [5, 3], [2, 4]];
const pgcd = (a: number, b: number): number => (b ? pgcd(b, a % b) : Math.abs(a));

// Les points du bord, dans l'ordre du tour : chaque côté porte pgcd(du, dv) pas.
const BORD: [number, number][] = SOMMETS.flatMap(([u, v], k) => {
  const [u2, v2] = SOMMETS[(k + 1) % SOMMETS.length];
  const n = pgcd(Math.abs(u2 - u), Math.abs(v2 - v));
  return Array.from({ length: n }, (_, j): [number, number] => [u + ((u2 - u) * j) / n, v + ((v2 - v) * j) / n]);
});
const surLeBord = (u: number, v: number) => BORD.some(([a, b]) => a === u && b === v);
// Les points intérieurs, rang par rang.
const DEDANS: [number, number][] = [];
for (let v = 0; v < RANGS; v++) for (let u = 0; u < COLS; u++) if (!surLeBord(u, v) && dansPoly(u, v, SOMMETS)) DEDANS.push([u, v]);
const AIRE = DEDANS.length + BORD.length / 2 - 1;

const CONTOUR = SOMMETS.map(ecran);
export const dessin: Dessin = (P) => {
  // Le décor : le réseau de points.
  for (let v = 0; v < RANGS; v++) for (let u = 0; u < COLS; u++) P.point(...ecran([u, v]), 1.1, "pale");
  // Le polygone, sommets sur le réseau, et son aire en grain léger.
  P.etape("souffle");
  P.trace(CONTOUR, { ferme: true, pas: 2.2, r: 0.75, c: "encre", t0: 0, t1: 0.3 });
  P.semer((x, y) => dansPoly(x, y, CONTOUR), [X0, Y0, X0 + COLS * PAS, Y0 + RANGS * PAS], { d: 4.2, r: 0.5, c: "gris", t0: 0.1, t1: 0.35 });
  // Les points du bord, un à un, en faisant le tour.
  BORD.forEach((q) => {
    P.etape("tic");
    P.bille(...ecran(q), 5, "encre", 0);
  });
  // Les points intérieurs, un à un.
  DEDANS.forEach((q, k) => {
    P.etape(k === DEDANS.length - 1 ? "carillon" : "tic");
    P.bille(...ecran(q), 5, "bleu", 0);
    if (k === DEDANS.length - 1)
      P.texte(180, 220, `A = ${DEDANS.length} + ${BORD.length}/2 − 1 = ${AIRE}`, { police: "sans", gras: true, taille: 17, c: "rose" });
  });
};

// Une lueur fait le tour du bord ; les points intérieurs s'allument tour à tour.
export const vie: Vie = vies.selon(
  [(p) => p.c === "bleu", vies.tour(DEDANS.map(ecran), { v: 3, ampl: 1.45 })],
  [(p) => p.e >= 2 && p.e <= BORD.length + 1, vies.lueur(X0 + 5.5 * PAS, Y0 + 3 * PAS, { v: 0.25, ampl: 0.6 })],
);
