/* 046999d7-8d3e-4ec7-a61c-c1762e73b917 — Quel est l'énoncé du principe de Pascal, à la base des presses et freins hydrauliques ? → Toute variation de pression en un point d'un liquide se transmet intégralement en tout point de ce liquide. Une presse hydraulique : on enfonce le petit piston, des flèches de pression toutes de même longueur gagnent chaque recoin du liquide enfermé, et le grand piston soulève une voiture. */
import { aplat, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "physpascal";

// Le récipient : un tube étroit à gauche, un large à droite, reliés par le bas.
const G0 = 56, G1 = 80, D0 = 196, D1 = 316, CANAL = 182, FOND = 214;
const PETIT = 112, GRAND = 148; // le dessous de chaque piston
const dansLiquide = (x: number, y: number) =>
  y < FOND && ((x > G0 && x < G1 && y > PETIT) || (y > CANAL && x > G0 && x < D1) || (x > D0 && x < D1 && y > GRAND));

// Les flèches de pression : toutes de la même longueur, chacune vers sa paroi.
const L = 13;
const FLECHES: { x: number; y: number; dx: number; dy: number }[] = [
  { x: 69, y: 138, dx: -1, dy: 0 },
  { x: 67, y: 160, dx: 1, dy: 0 },
  { x: 102, y: 192, dx: 0, dy: 1 },
  { x: 134, y: 206, dx: 0, dy: -1 },
  { x: 166, y: 192, dx: 0, dy: 1 },
  { x: 216, y: 176, dx: -1, dy: 0 },
  { x: 256, y: 194, dx: 0, dy: 1 },
  { x: 296, y: 176, dx: 1, dy: 0 },
  { x: 236, y: 172, dx: 0, dy: -1 },
  { x: 276, y: 172, dx: 0, dy: -1 },
];

// La voiture, posée sur le grand piston.
const CAISSE: [number, number][] = [[214, 132], [214, 118], [232, 115], [244, 100], [276, 100], [288, 115], [302, 118], [302, 132]];

export const dessin: Dessin = (P) => {
  // Le décor : les parois du récipient.
  P.trace([[G0, 62], [G0, FOND], [D1, FOND], [D1, 96]], { pas: 2.4, r: 0.8, c: "gris" });
  P.trace([[G1, 62], [G1, CANAL], [D0, CANAL], [D0, 96]], { pas: 2.4, r: 0.8, c: "gris" });
  // Le liquide, enfermé sous les deux pistons.
  P.etape("souffle");
  P.semer(dansLiquide, [G0, PETIT, D1, FOND], {
    d: 2.6,
    r: 0.7,
    c: "bleu",
    proba: (x, y) => (!dansLiquide(x + 4, y) || !dansLiquide(x - 4, y) || !dansLiquide(x, y + 4) || !dansLiquide(x, y - 4) ? 1 : 0.35),
    t: (x) => (0.3 * (x - G0)) / (D1 - G0),
  });
  // On enfonce le petit piston.
  P.etape("goutte");
  aplat(P, rect(G0 + 2, PETIT - 8, G1 - 2, PETIT), "encre", { d: 1.2, fond: 0.6, bord: 2 });
  P.ligne(68, PETIT - 8, 68, 74, { pas: 1.8, r: 0.9, c: "encre" });
  P.ligne(58, 74, 78, 74, { pas: 1.6, r: 0.9, c: "encre" });
  P.ligne(68, 28, 68, 60, { pas: 2, r: 1, c: "encre", t0: 0, t1: 0.2 });
  for (const s of [-1, 1]) P.ligne(68, 62, 68 + 6 * s, 54, { pas: 1.8, r: 1, c: "encre", t0: 0.2, t1: 0.25 });
  // La pression gagne tout le liquide, partout la même.
  FLECHES.forEach(({ x, y, dx, dy }) => {
    P.etape("tic");
    const [bx, by] = [x + dx * L, y + dy * L];
    P.ligne(x, y, bx, by, { pas: 1.4, r: 1, c: "rose", t0: 0, t1: 0.08 });
    for (const s of [-1, 1]) P.ligne(bx, by, bx - dx * 4 + dy * 3.5 * s, by - dy * 4 + dx * 3.5 * s, { pas: 1.4, r: 0.95, c: "rose", t0: 0.08, t1: 0.1 });
  });
  // Le grand piston soulève la voiture.
  P.etape("carillon");
  aplat(P, rect(D0 + 2, GRAND - 8, D1 - 2, GRAND), "encre", { d: 1.3, fond: 0.5, bord: 2 });
  aplat(P, CAISSE, "encre", { d: 1.5, fond: 0.15, bord: 2 });
  for (const x of [232, 284]) P.bille(x, 133, 7, "encre", 0.1);
  P.texte(138, 130, "Pascal", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// On pousse, on relâche : le petit piston descend beaucoup, le grand monte un peu,
// et toutes les flèches de pression poussent ensemble, de la même longueur.
const N_FLECHES = FLECHES.length;
export const vie: Vie = (p, _i, t) => {
  const s = 0.5 - 0.5 * Math.cos(t * 1.6);
  if (p.e === 2) return [0, 4 * s, 1, 1];
  if (p.e >= 3 && p.e < 3 + N_FLECHES) {
    const { dx, dy } = FLECHES[p.e - 3];
    return [1.8 * s * dx, 1.8 * s * dy, 1, 1];
  }
  if (p.e === 3 + N_FLECHES && p.c === "encre") return [0, -1.2 * s, 1, 1];
  return [0, 0, 1, 1];
};
