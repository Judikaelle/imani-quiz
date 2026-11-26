/* 20a354f5-4ce5-4927-bcd0-5e2d2c33800c — Wilhelm Ostwald reçoit le prix Nobel de chimie 1909 pour ses travaux sur quel phénomène, ainsi que sur l'équilibre chimique et les vitesses de réaction ? → La catalyse. Deux atomes descendent sur une plaque de platine, en repartent liés, et la plaque reste entière : c'est elle, le catalyseur. */
import { proche, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "chimieostwald";

// La plaque de platine : trois rangées d'atomes, en quinconce.
const RP = 5.6, PASP = 12.4, Y1 = 170;
const PLATINE: [number, number][] = [0, 1, 2].flatMap((r) =>
  Array.from({ length: 22 }, (_, k): [number, number] => [44 + k * PASP + (r % 2 ? PASP / 2 : 0), Y1 + r * 10]),
);
const RA = 8.5, YA = Y1 - RP - RA + 1;
// Les deux atomes qui se posent, et la molécule qui repart.
const BLEU: [number, number] = [104, YA];
const ORANGE: [number, number] = [104 + 2 * RA, YA];
const LIBRE: [number, number] = [262, 58];
const ANGLE = -0.5;

function atome(P: Pinceau, [x, y]: [number, number], c: Couleur, t: number) {
  P.bille(x, y, RA, c, t);
}
// Un trajet en pointillé, pâle, du ciel jusqu'au point d'arrivée.
function trajet(P: Pinceau, pts: [number, number][]) {
  P.trace(pts, { pas: 4.2, r: 0.75, c: "gris", t0: 0, t1: 0.2 });
}

export const dessin: Dessin = (P) => {
  // Le décor : le bord de la table.
  P.ligne(30, Y1 + 30, 330, Y1 + 30, { pas: 3.4, r: 0.6, c: "pale" });
  // La plaque de platine.
  P.etape("souffle");
  PLATINE.forEach(([x, y], k) => P.bille(x, y, RP, "gris", (0.3 * k) / PLATINE.length));
  P.texte(30, Y1 + 11, "Pt", { police: "sans", gras: true, taille: 14, c: "gris", aligne: "right" });
  // Un premier atome se pose...
  P.etape("goutte");
  trajet(P, [[56, 30], [BLEU[0] - 3, BLEU[1] - RA - 5]]);
  atome(P, BLEU, "bleu", 0.2);
  // ... puis un second, à côté.
  P.etape("goutte");
  trajet(P, [[170, 30], [ORANGE[0] + 3, ORANGE[1] - RA - 5]]);
  atome(P, ORANGE, "orange", 0.2);
  // Ils repartent liés, en une seule molécule.
  P.etape("goutte");
  trajet(P, [[(BLEU[0] + ORANGE[0]) / 2 + 8, YA - RA - 10], [196, 96], [LIBRE[0] - 22, LIBRE[1] + 12]]);
  const d = RA * 0.85;
  atome(P, [LIBRE[0] - d * Math.cos(ANGLE), LIBRE[1] - d * Math.sin(ANGLE)], "bleu", 0.2);
  atome(P, [LIBRE[0] + d * Math.cos(ANGLE), LIBRE[1] + d * Math.sin(ANGLE)], "orange", 0.24);
  // La plaque, elle, est restée entière : c'est le catalyseur.
  P.etape("carillon");
  P.trace([[44 - RP, Y1 + 30 + 8], [44 - RP, Y1 + 30 + 13], [44 + 21.5 * PASP + RP, Y1 + 30 + 13], [44 + 21.5 * PASP + RP, Y1 + 30 + 8]], { pas: 1.8, r: 0.9, c: "rose", t0: 0, t1: 0.25 });
  P.texte(180, Y1 + 56, "catalyseur", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// La molécule libérée tourne sur elle-même en s'éloignant ; les atomes de la plaque frémissent à peine.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 4 && p.c !== "gris") {
    const a = 0.35 * Math.sin(t * 1.4);
    const dx = p.x - LIBRE[0], dy = p.y - LIBRE[1];
    return [dx * Math.cos(a) - dy * Math.sin(a) - dx + 2 * Math.sin(t * 1.4), dx * Math.sin(a) + dy * Math.cos(a) - dy - 3 * Math.sin(t * 1.4), 1, 1];
  }
  if (p.e === 1) {
    const k = proche(p.x, p.y, PLATINE);
    return [0.5 * Math.sin(t * 5 + k * 1.7), 0.3 * Math.sin(t * 4 + k * 2.3), 1, 1];
  }
  return [0, 0, 1, 1];
};
