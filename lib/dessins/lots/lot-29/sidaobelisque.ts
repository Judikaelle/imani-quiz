/* 5bdc06f9-2286-45c7-9cef-f76ca4fd8ca1 — Quelle association a coiffé d'un préservatif rose géant l'obélisque de la Concorde, à Paris, le 1er décembre 1993 ? → Act Up-Paris. L'obélisque sur son piédestal, puis la gaine rose qui le couvre de bas en haut, jusqu'au réservoir de la pointe, avec Act Up-Paris au carillon. */
import { aplat, borne, distBord, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "sidaobelisque";

const AX = 150, SOL = 216;
// Le piédestal, puis le fût qui s'amincit et son pyramidion.
const SOCLE = rect(AX - 22, 176, AX + 22, SOL - 6);
const CORNICHE = rect(AX - 26, 170, AX + 26, 176);
const BASE = rect(AX - 27, SOL - 6, AX + 27, SOL);
const FUT: [number, number][] = [[AX - 11, 170], [AX - 7, 48], [AX + 7, 48], [AX + 11, 170]];
const PYRAMIDION: [number, number][] = [[AX - 7, 48], [AX, 34], [AX + 7, 48]];
// La gaine : un peu plus large que le fût, arrondie en haut, avec son réservoir.
const GAINE: [number, number][] = [[AX - 14, 168], [AX - 10, 50], [AX - 8, 40], [AX - 4, 32], [AX + 4, 32], [AX + 8, 40], [AX + 10, 50], [AX + 14, 168]];
const RES = { x: AX, y: 25, r: 5 };
const BANDES = 6, HAUT = 32, BAS = 168;
const dansGaine = (x: number, y: number) => {
  let d = false;
  for (let i = 0, j = GAINE.length - 1; i < GAINE.length; j = i++) {
    const [xi, yi] = GAINE[i], [xj, yj] = GAINE[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
};

export const dessin: Dessin = (P) => {
  // Le décor : le pavé de la place.
  P.ligne(40, SOL + 2, 260, SOL + 2, { pas: 3.4, r: 0.6, c: "pale" });
  // L'obélisque, sur son piédestal.
  P.etape("souffle");
  for (const pts of [BASE, SOCLE, CORNICHE]) aplat(P, pts, "gris", { d: 1.6, r: 0.65, fond: 0.25, bord: 1.4 });
  aplat(P, FUT, "encre", { d: 1.5, r: 0.6, fond: 0.18, bord: 1.8, t: (_x, y) => (0.3 * (170 - y)) / 122 });
  aplat(P, PYRAMIDION, "encre", { d: 1.3, r: 0.6, fond: 0.3, bord: 1.5, t: () => 0.3 });
  // La gaine rose monte, bande après bande, avec son bourrelet en bas.
  for (let k = 0; k < BANDES; k++) {
    P.etape("tic");
    const y1 = BAS - ((BAS - HAUT) * k) / BANDES, y0 = BAS - ((BAS - HAUT) * (k + 1)) / BANDES;
    P.semer((x, y) => y >= y0 && y < y1 && dansGaine(x, y), [AX - 15, y0, AX + 15, y1], {
      d: 1.25,
      r: 0.65,
      c: "rose",
      proba: (x, y) => 0.4 + 0.6 * Math.exp(-distBord(x, y, GAINE) / 1.4),
      t: (_x, y) => (0.12 * (y1 - y)) / (y1 - y0),
    });
    if (k === 0) P.ligne(AX - 15, 168.5, AX + 15, 168.5, { pas: 0.9, r: 1.1, c: "rose" });
  }
  // Le réservoir, à la pointe, et qui l'a posé.
  P.etape("carillon");
  P.disque(RES.x, RES.y, RES.r, { d: 1.1, r: 0.65, c: "rose", proba: (x, y) => 0.25 + 0.75 * borne((Math.hypot(x - RES.x, y - RES.y) - RES.r + 2) / 2) });
  P.ligne(AX - 2.5, 30, AX + 2.5, 30, { pas: 1, r: 0.65, c: "rose" });
  P.texte(262, 112, "Act Up-Paris", { police: "sans", gras: true, taille: 19, c: "rose" });
  P.texte(262, 138, "1er décembre 1993", { police: "sans", taille: 13, c: "gris" });
};

// La gaine se gonfle et se dégonfle doucement autour du fût.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose" || p.e < 2) return [0, 0, 1, 1];
  const s = 0.07 * (0.5 + 0.5 * Math.sin(t * 1.4)) * borne((BAS - p.y) / 30);
  return [(p.x - AX) * s, 0, 1, 1];
};
