/* 39b0b90e-0c5e-4a9a-a21c-f37ae2317b7e — Avec plus de 150 millions d'habitants, quelle île indonésienne est la plus peuplée du monde ? → Java. Deux grilles de cent pour l'Indonésie : 56 personnes sur 100 sont roses, celles de Java, et seulement 7 parcelles sur 100 du territoire. */
import { proche, rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "geojava";
// Deux grilles de dix sur dix : les habitants à gauche, le territoire à droite.
const PAS = 13, Y0 = 46;
const XG = 30, XD = 200;
const CASES = (x0: number): [number, number][] => Array.from({ length: 100 }, (_, k): [number, number] => [x0 + (k % 10) * PAS + PAS / 2, Y0 + Math.floor(k / 10) * PAS + PAS / 2]);
const GENS = CASES(XG), SOL = CASES(XD);
const JAVA_GENS = 56, JAVA_SOL = 7;
// Les cases de Java d'abord, dans l'ordre de lecture.
const ROSES_GENS = GENS.slice(0, JAVA_GENS), ROSES_SOL = SOL.slice(0, JAVA_SOL);
if (ROSES_GENS.length !== 56 || ROSES_SOL.length !== 7) throw new Error("geojava : les comptes ne sont pas 56 et 7");

/** Une personne : la tête, et les épaules en demi-disque. */
function personne(P: Pinceau, x: number, y: number, c: Couleur, t: number) {
  P.bille(x, y - 3, 2.1, c, t);
  P.semer((px, py) => py >= y + 0.5 && ((px - x) / 4.2) ** 2 + ((py - (y + 5.5)) / 5) ** 2 <= 1, [x - 4.2, y + 0.5, x + 4.2, y + 5.5], { d: 1.15, r: 0.6, c, t: () => t + 0.02 });
}
/** Une parcelle : un carré au bord pointillé, plein quand elle est de Java. */
function parcelle(P: Pinceau, x: number, y: number, c: Couleur, plein: boolean, t: number) {
  const h = PAS / 2 - 1.5;
  P.trace(rect(x - h, y - h, x + h, y + h), { ferme: true, pas: 1.5, r: 0.6, c, t0: t, t1: t + 0.04 });
  if (plein) P.semer(() => true, [x - h + 1.2, y - h + 1.2, x + h - 1.2, y + h - 1.2], { d: 1.3, r: 0.6, c, t: () => t + 0.05 });
}

export const dessin: Dessin = (P) => {
  // Le décor : le cadre de chaque grille.
  for (const x0 of [XG, XD]) P.trace(rect(x0 - 3, Y0 - 3, x0 + 10 * PAS + 3, Y0 + 10 * PAS + 3), { ferme: true, pas: 3.4, r: 0.55, c: "pale" });
  // Les habitants du reste de l'Indonésie.
  P.etape("souffle");
  GENS.slice(JAVA_GENS).forEach(([x, y], k) => personne(P, x, y, "gris", (0.3 * k) / 44));
  // Ceux de Java : 56 sur 100.
  P.etape("souffle");
  ROSES_GENS.forEach(([x, y], k) => personne(P, x, y, "rose", (0.35 * k) / 56));
  P.texte(XG + 5 * PAS, Y0 + 10 * PAS + 24, "56 % des habitants", { police: "sans", gras: true, taille: 14, c: "rose" });
  // Le territoire du reste de l'Indonésie.
  P.etape("souffle");
  SOL.slice(JAVA_SOL).forEach(([x, y], k) => parcelle(P, x, y, "gris", false, (0.3 * k) / 93));
  // Celui de Java : 7 parcelles sur 100.
  P.etape("carillon");
  ROSES_SOL.forEach(([x, y], k) => parcelle(P, x, y, "rose", true, 0.04 * k));
  P.texte(XD + 5 * PAS, Y0 + 10 * PAS + 24, "7 % du territoire", { police: "sans", gras: true, taille: 14, c: "rose" });
};

// Les sept parcelles de Java s'allument tour à tour ; ses habitants se serrent et se desserrent, ensemble.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose" && p.x >= XD, vies.tour(ROSES_SOL, { v: 2.5, ampl: 1.6 })],
  [
    (p) => p.c === "rose" && p.x < XD,
    (p, _i, t) => {
      const [x, y] = ROSES_GENS[proche(p.x, p.y, ROSES_GENS)];
      const s = 0.06 * Math.sin(t * 2.4);
      return [(x - (XG + 5 * PAS)) * s * 0.25, (y - (Y0 + 5 * PAS)) * s * 0.25, 1, 1];
    },
  ],
);
