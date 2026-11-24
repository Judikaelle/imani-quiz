/* d697faab-0792-42fa-8deb-145117019585 — Quel jeu de puzzle, créé en 1984 par le programmeur soviétique Alexey Pajitnov, consiste à faire pivoter et empiler des pièces géométriques pour compléter des lignes horizontales ? → Tetris. Un tétromino — quatre carrés, posés un à un — plus une balle de tennis : TETR + IS. */
import { aplat, borne, dist, rect, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "jeutetris";
const S = 28, OX = 68, OY = 60;
const CARRES: [number, number][] = [[0, 0], [1, 0], [2, 0], [1, 1]]; // le T
const PIVOT: [number, number] = [OX + 1.5 * S, OY + 0.5 * S];
const BX = 258, BY = 88, BR = 40;
// Les deux coutures, « )( » : deux arcs de cercles posés hors de la balle.
const couture = (x: number, y: number) =>
  Math.abs(dist(x, y, BX - 1.25 * BR, BY) - 0.85 * BR) < 2.6 || Math.abs(dist(x, y, BX + 1.25 * BR, BY) - 0.85 * BR) < 2.6;
const LIGNE = 176;
export const dessin: Dessin = (P) => {
  // Le tétromino : quatre carrés, un par un.
  CARRES.forEach(([i, j]) => {
    P.etape("tic");
    const x = OX + i * S, y = OY + j * S;
    aplat(P, rect(x + 1.6, y + 1.6, x + S - 1.6, y + S - 1.6), "violet", { d: 1.1, r: 0.85, fond: 0.6, bord: 3 });
  });
  // La balle de tennis, ses coutures laissées en blanc.
  P.etape("goutte");
  const ombre = (x: number, y: number) => borne(dist(x, y, BX - BR * 0.4, BY - BR * 0.45) / (BR * 1.5));
  P.semer((x, y) => dist(x, y, BX, BY) <= BR && !couture(x, y), [BX - BR, BY - BR, BX + BR, BY + BR], {
    d: 1.35,
    r: (x, y) => 0.6 + 0.45 * ombre(x, y),
    c: (x, y) => (P.rng() < ombre(x, y) ** 2 * 0.9 ? "vert" : "jaune"),
    proba: (x, y) => (dist(x, y, BX, BY) > BR - 2.2 ? 1 : 0.45 + 0.55 * ombre(x, y)),
    t: (x, y) => (0.3 * dist(x, y, BX, BY)) / BR,
  });
  // Le nom : TETR(omino) + (tenn)IS.
  P.etape("carillon");
  P.texte(PIVOT[0], LIGNE, "TETR", { police: "titre", taille: 36, c: "rose" });
  P.texte(206, LIGNE, "+", { police: "titre", taille: 30, c: "gris" });
  P.texte(BX, LIGNE, "IS", { police: "titre", taille: 36, c: "rose" });
};
// La pièce pivote d'un quart de tour toutes les trois secondes ; la balle rebondit.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "violet") {
    const u = t % 3, n = Math.floor(t / 3);
    const lisse = u < 2.6 ? 0 : 0.5 - 0.5 * Math.cos(((u - 2.6) / 0.4) * Math.PI);
    return [...tourne(p, PIVOT[0], PIVOT[1], (Math.PI / 2) * (n + lisse)), 1, 1];
  }
  if (p.c === "jaune" || p.c === "vert") return [0, -6 * Math.abs(Math.sin(t * 2.2)), 1, 1];
  return [0, 0, 1, 1];
};
