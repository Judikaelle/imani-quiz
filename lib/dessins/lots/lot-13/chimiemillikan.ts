/* ab311d95-5e67-40dd-9a89-a64628130574 — Quelle expérience, menée par Robert Millikan à partir de 1908 et publiée en 1913, a permis de mesurer avec précision la charge électrique élémentaire de l'électron ? → L'expérience de la goutte d'huile. Des gouttelettes d'huile flottent entre les deux plaques d'un condensateur, chacune avec ses charges comptées — 2, 4, 3 — ; la dernière n'en porte qu'une : la charge élémentaire, e. */
import { forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "chimiemillikan";

const PX0 = 60, PX1 = 300, HAUT = 36, BAS = 204;
const R = 16;
// Les gouttes : leur place et leur nombre de charges ; la dernière n'en a qu'une.
const GOUTTES: [number, number, number][] = [[104, 92, 2], [172, 160, 4], [230, 90, 3], [266, 166, 1]];
// Une goutte : un rond, et sa pointe en haut.
const goutte = (x: number, y: number) => (px: number, py: number) => {
  const pointe = y - 2.3 * R;
  if ((px - x) ** 2 + (py - y) ** 2 <= R * R) return true;
  return py < y && py > pointe && Math.abs(px - x) <= R * ((py - pointe) / (y - pointe)) ** 1.6;
};

function charge(P: Pinceau, x: number, y: number, c: Couleur) {
  P.ligne(x - 3.4, y, x + 3.4, y, { pas: 0.9, r: 1.05, c, t0: 0.15, t1: 0.2 });
}

export const dessin: Dessin = (P) => {
  // Le décor : les deux plaques du condensateur et leur pile.
  for (const y of [HAUT, BAS]) P.semer(() => true, [PX0, y - 3, PX1, y + 3], { d: 1.4, r: 0.7, c: "gris" });
  P.trace([[PX0, HAUT], [30, HAUT], [30, 112]], { pas: 2.4, r: 0.6, c: "gris" });
  P.trace([[30, 128], [30, BAS], [PX0, BAS]], { pas: 2.4, r: 0.6, c: "gris" });
  P.ligne(20, 112, 40, 112, { pas: 1.6, r: 0.8, c: "gris" });
  P.ligne(25, 128, 35, 128, { pas: 1.6, r: 0.8, c: "gris" });
  P.texte(316, HAUT + 6, "+", { police: "titre", taille: 18, c: "gris" });
  P.texte(316, BAS + 6, "−", { police: "titre", taille: 18, c: "gris" });
  // Les gouttes d'huile, une à une, avec leurs charges.
  GOUTTES.forEach(([x, y, n], k) => {
    const fin = k === GOUTTES.length - 1;
    P.etape(fin ? "carillon" : "goutte");
    forme(P, goutte(x, y), [x - R, y - 2.3 * R, x + R, y + R], fin ? "rose" : (px, py) => (py > y + R * 0.3 ? "orange" : "jaune"), { d: 1.15, r: 0.75, fond: 0.35, e: 2 });
    // Les charges, empilées : on les compte.
    for (let j = 0; j < n; j++) charge(P, x, y + 2 + (j - (n - 1) / 2) * 5.8, "encre");
    P.texte(x + R + 7, y + 5, n === 1 ? "e" : `${n}e`, { police: "titre", taille: fin ? 22 : 16, c: fin ? "rose" : "gris", aligne: "left" });
  });
};

// Les gouttes flottent entre les plaques, chacune à son rythme.
export const vie: Vie = (p, _i, t) => (p.e > 0 ? [0, 1.8 * Math.sin(t * 1.3 + p.e * 1.9), 1, 1] : [0, 0, 1, 1]);
