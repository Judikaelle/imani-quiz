/* 6827f1a7-3d0b-416f-b676-432f667c8d95 — Quel pilote moto détient le record absolu du plus grand nombre de titres de champion du monde de vitesse (toutes catégories confondues), avec 15 titres remportés entre 1966 et 1975 ? → Giacomo Agostini. Quinze coupes comptées une à une : une rangée de 8 en 500 cm³, une rangée de 7 en 350 cm³. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "motoagostini";
const XG = 96, PAS = 30;
const Y500 = 78, Y350 = 152;
const COUPES: [number, number][] = [
  ...Array.from({ length: 8 }, (_, k): [number, number] => [XG + k * PAS, Y500]),
  ...Array.from({ length: 7 }, (_, k): [number, number] => [XG + k * PAS, Y350]),
];
/** Une coupe : la vasque, deux anses, le pied et le socle. */
function coupe(P: Pinceau, x: number, y: number, c: Couleur, bord: Couleur) {
  P.semer((px, py) => py >= y - 12 && py <= y && ((px - x) / 9) ** 2 + ((py - (y - 12)) / 12) ** 2 <= 1, [x - 9, y - 12, x + 9, y], {
    d: 1.1,
    r: 0.7,
    c: (px, py) => (((px - x) / 9) ** 2 + ((py - (y - 12)) / 12) ** 2 > 0.55 || py < y - 11 ? bord : c),
  });
  for (const s of [-1, 1]) P.trace([[x + s * 8.5, y - 10], [x + s * 13, y - 9], [x + s * 12, y - 4], [x + s * 6, y - 2]], { pas: 1.4, r: 0.6, c: bord });
  P.ligne(x, y + 1, x, y + 7, { pas: 1.4, r: 0.75, c: bord });
  P.ligne(x - 6, y + 9, x + 6, y + 9, { pas: 1.3, r: 0.8, c: bord });
}
export const dessin: Dessin = (P) => {
  // Le décor : les deux étagères.
  for (const y of [Y500, Y350]) P.ligne(XG - 18, y + 12, XG + 7 * PAS + 18, y + 12, { pas: 3.4, r: 0.6, c: "pale" });
  // Quinze titres, un par un : huit en 500 cm³, puis sept en 350 cm³.
  COUPES.forEach(([x, y], k) => {
    const fin = k === 14;
    P.etape(fin ? "carillon" : "tic");
    coupe(P, x, y, fin ? "rose" : "jaune", fin ? "rose" : "orange");
    if (k === 0) P.texte(XG - 22, Y500 - 2, "500 cm³", { aligne: "right", police: "sans", gras: true, taille: 14, c: "encre" });
    if (k === 8) P.texte(XG - 22, Y350 - 2, "350 cm³", { aligne: "right", police: "sans", gras: true, taille: 14, c: "encre" });
    if (fin) P.texte(XG + 7 * PAS + 12, Y350 - 4, "15", { police: "titre", taille: 34, c: "rose" });
  });
};
// Les coupes s'allument tour à tour, des 500 aux 350.
export const vie: Vie = vies.tour(COUPES, { filtre: (p) => p.e > 0, v: 3, ampl: 1.5 });
