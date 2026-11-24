/* 71b126a2-b675-47f2-9c82-79f10c99256c — Quel pays insulaire d'Océanie, composé de deux îles principales, compte environ quatre fois plus de moutons que d'habitants ? → La Nouvelle-Zélande. Un personnage par million d'habitants, un mouton par million de moutons : cinq personnes (5,3 M) face à un troupeau de vingt-trois moutons (23,3 M), comptés un à un. */
import { borne, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "moutonsnz";
const SOL = 196;
// Cinq personnes, en deux rangs.
const GENS: [number, number][] = [[40, 108], [70, 108], [100, 108], [55, 168], [85, 168]];
// Vingt-trois moutons : quatre rangs de six, moins un.
const TROUPEAU: [number, number][] = Array.from({ length: 23 }, (_, k) => {
  const rang = Math.floor(k / 6), col = k % 6;
  return [150 + col * 30 + (rang % 2) * 12, 56 + rang * 36];
});
const TETE = (cx: number, cy: number): [number, number] => [cx - 11, cy - 3];
export const dessin: Dessin = (P) => {
  // Le décor : le pré.
  P.ligne(24, SOL, 336, SOL, { pas: 3.4, r: 0.6, c: "pale" });
  // Les cinq personnes : une tête, un buste.
  GENS.forEach(([x, y], k) => {
    P.etape("goutte");
    P.bille(x, y - 22, 5, "encre", 0);
    const dx = (px: number) => Math.abs(px - x);
    P.semer((px, py) => py >= y - 14 && py <= y + 15 && (py < y + 1 ? dx(px) <= 7 && !(py < y - 11 && dx(px) > 4.5) : dx(px) <= 5 && dx(px) >= 0.9), [x - 8, y - 14, x + 8, y + 15], {
      d: 1.2,
      r: 0.75,
      c: "encre",
    });
    if (k === 4) P.texte(70, 210, "5,3 M", { police: "sans", gras: true, taille: 15, c: "encre" });
  });
  // Les vingt-trois moutons : une toison, une tête, quatre pattes.
  TROUPEAU.forEach(([x, y], k) => {
    P.etape(k === 22 ? "carillon" : "tic");
    P.semer((px, py) => ((px - x) / 10) ** 2 + ((py - y) / 7) ** 2 <= 1, [x - 10, y - 7, x + 10, y + 7], {
      d: 1.25,
      r: (px, py) => (((px - x) / 10) ** 2 + ((py - y) / 7) ** 2 > 0.6 ? 0.85 : 0.6),
      c: "gris",
      proba: (px, py) => (((px - x) / 10) ** 2 + ((py - y) / 7) ** 2 > 0.6 ? 1 : 0.4),
    });
    const [tx, ty] = TETE(x, y);
    P.disque(tx, ty, 3.2, { d: 1, r: 0.7, c: "encre" });
    for (const dx of [-6, -2, 3, 7]) P.ligne(x + dx, y + 6, x + dx, y + 11, { pas: 1.6, r: 0.6, c: "encre" });
    if (k === 22) P.texte(250, 210, "23,3 M", { police: "sans", gras: true, taille: 15, c: "rose" });
  });
};
// Les moutons broutent : le cou se plie et la tête plonge vers l'herbe, chacun à son rythme.
export const vie: Vie = (p, _i, t) => {
  if (p.e < GENS.length + 1) return [0, 0, 1, 1];
  const [x, y] = TROUPEAU[p.e - GENS.length - 1];
  const plie = borne((x - 2 - p.x) / 7) * borne((y + 8 - p.y) / 4) * Math.max(0, Math.sin(t * 1.3 + ((p.e * 2.1) % 6.28)));
  return [...tourne(p, x - 5, y - 1, -0.55 * plie), 1, 1];
};
