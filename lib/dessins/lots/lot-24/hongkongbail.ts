/* 21862fba-4ca9-4425-b374-f7424e0e3351 — Quelle métropole asiatique, ancienne colonie britannique rétrocédée à la Chine en 1997, est un centre financier mondial majeur ? → Hong Kong. Le bail des Nouveaux Territoires : quatre-vingt-dix-neuf années, une par point, de 1898 à 1997 — dix rangées de dix, moins une case. */
import { rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "hongkongbail";

// Les 99 années du bail, dix par rangée : 1898 en haut à gauche, la dernière en bas, à côté de la case vide.
const PAS = 15.5, XG = 180 - 4.5 * PAS, YH = 40;
const ANNEES: [number, number][] = Array.from({ length: 99 }, (_, k): [number, number] => [XG + (k % 10) * PAS, YH + Math.floor(k / 10) * PAS]);
// La feuille du bail.
const FEUILLE = rect(XG - 16, YH - 18, XG + 9 * PAS + 16, YH + 9 * PAS + 18);

export const dessin: Dessin = (P) => {
  // Le décor : la feuille du bail, et le coin replié.
  P.trace(FEUILLE, { ferme: true, pas: 3, r: 0.6, c: "pale" });
  P.trace([[FEUILLE[1][0] - 12, FEUILLE[1][1]], [FEUILLE[1][0] - 12, FEUILLE[1][1] + 12], [FEUILLE[1][0], FEUILLE[1][1] + 12]], { pas: 2.5, r: 0.6, c: "pale" });
  // Une année par point, d'un trait.
  ANNEES.forEach(([x, y], k) => {
    const fin = k === 98;
    P.etape(fin ? "carillon" : "tic");
    P.disque(x, y, 4.2, { d: 1, r: 0.72, c: fin ? "rose" : "encre", t0: 0, t1: 0.04 });
    if (k === 0) P.texte(XG - 26, YH, "1898", { police: "sans", gras: true, taille: 15, c: "encre", aligne: "right" });
    if (fin) P.texte(XG + 9 * PAS + 26, y, "1997", { police: "sans", gras: true, taille: 15, c: "rose", aligne: "left" });
  });
};

// Le temps court sur le bail : une lueur passe d'année en année, de 1898 à 1997.
export const vie: Vie = vies.tour(ANNEES, { filtre: (p) => p.e > 0, v: 14, ampl: 1.45 });
