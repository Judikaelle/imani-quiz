/* ef967550-fd24-4a32-8ec4-c1df8f186547 — Avec 8 502 km², quel lac artificiel ghanéen, formé par le barrage d'Akosombo, est le plus grand réservoir artificiel du monde par sa superficie ? → Lac Volta. Le Ghana en mille points : le barrage se pose, et l'eau remonte derrière lui jusqu'à couvrir 36 points sur 1 000, les 3,6 % du pays. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "voltaghana";

// Mille cases : 40 colonnes de 25.
const NC = 40, NL = 25, PAS = 6.2;
const X0 = 180 - ((NC - 1) * PAS) / 2, Y0 = 46;
const xDe = (c: number) => X0 + c * PAS;
const yDe = (l: number) => Y0 + l * PAS;
// Le lac, rang par rang, du barrage vers l'amont : 36 cases.
const LAC: [number, number][][] = [
  [[25, 17]],
  [[24, 16], [25, 16], [26, 16]],
  [[20, 15], [21, 15], [24, 15], [25, 15], [26, 15]],
  [[22, 14], [23, 14], [24, 14], [25, 14], [26, 14]],
  [[24, 13], [25, 13], [26, 13]],
  [[24, 12], [25, 12], [26, 12]],
  [[23, 11], [24, 11], [25, 11]],
  [[22, 10], [24, 10], [25, 10], [26, 10]],
  [[23, 9], [25, 9], [26, 9]],
  [[22, 8], [25, 8], [27, 8]],
  [[21, 7], [28, 7]],
  [[20, 6]],
];
const EAU = new Set(LAC.flat().map(([c, l]) => `${c},${l}`));

export const dessin: Dessin = (P) => {
  // Le Ghana : les 964 cases de terre.
  P.etape("souffle");
  for (let l = 0; l < NL; l++)
    for (let c = 0; c < NC; c++) if (!EAU.has(`${c},${l}`)) P.point(xDe(c), yDe(l), 1.05, "gris", (0.3 * c) / NC);
  P.texte(180, 24, "Ghana", { police: "sans", gras: true, taille: 16, c: "encre" });
  // Le barrage d'Akosombo.
  P.etape("goutte");
  P.ligne(xDe(24.3), yDe(17.6), xDe(25.7), yDe(17.6), { pas: 1.2, r: 1.2, c: "encre" });
  P.ligne(xDe(24.3), yDe(17.6) + 1.6, xDe(25.7), yDe(17.6) + 1.6, { pas: 1.2, r: 1.2, c: "encre" });
  // L'eau monte derrière lui, rang par rang.
  LAC.forEach((rang, k) => {
    P.etape(k === LAC.length - 1 ? "carillon" : "tic");
    for (const [c, l] of rang) P.point(xDe(c), yDe(l), 2.6, "bleu");
    if (k === LAC.length - 1) P.texte(180, 222, "3,6 %", { police: "titre", taille: 26, c: "rose" });
  });
};

// L'eau miroite, en vagues qui remontent du barrage.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "bleu") return [0, 0, 1, 1];
  const u = p.y - (yDe(18) - ((t * 30) % 90));
  return [0, 0, 1 + 0.3 * Math.exp(-(u * u) / 30), 1];
};
