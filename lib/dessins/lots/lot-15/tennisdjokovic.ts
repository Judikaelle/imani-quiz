/* 3b7962ca-b543-4ea6-ae64-cd4530191d3e — Quel joueur de tennis détient, à ce jour, le record masculin du plus grand nombre de titres en simple dans les quatre tournois majeurs ? → Novak Djokovic. Trois rangées de coupes comptées une à une : 20 pour Federer, 22 pour Nadal, puis les 24 de Djokovic, qui dépassent. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "tennisdjokovic";

const X0 = 30, PAS = 11.6;
// Les rangées, de haut en bas : Djokovic, Nadal, Federer ; y est le pied des coupes.
const RANGEES = [
  { y: 82, n: 24, c: "rose" as Couleur },
  { y: 142, n: 22, c: "gris" as Couleur },
  { y: 202, n: 20, c: "gris" as Couleur },
];
const xDe = (k: number) => X0 + k * PAS;
const DJOKO: [number, number][] = Array.from({ length: 24 }, (_, k): [number, number] => [xDe(k), RANGEES[0].y - 10]);

/** Une coupe : la vasque, le pied, le socle. */
function coupe(P: Pinceau, x: number, y: number, c: Couleur, t: number) {
  P.semer(
    (px, py) => {
      const dx = Math.abs(px - x);
      if (py >= y - 20 && py <= y - 10) return dx <= 5 * Math.sqrt(Math.max(0, 1 - ((py - (y - 20)) / 10) ** 2));
      if (py > y - 10 && py <= y - 3) return dx <= 1.2;
      if (py > y - 3 && py <= y) return dx <= 3.8;
      return false;
    },
    [x - 6, y - 21, x + 6, y + 1],
    { d: 1.05, r: 0.62, c, t0: t, t1: t + 0.06 },
  );
}

export const dessin: Dessin = (P) => {
  // Le décor : une étagère sous chaque rangée.
  for (const { y } of RANGEES) P.ligne(X0 - 10, y + 4, xDe(23) + 10, y + 4, { pas: 3.4, r: 0.55, c: "pale" });
  // Federer, puis Nadal, chacun d'un souffle.
  for (const r of [RANGEES[2], RANGEES[1]]) {
    P.etape("souffle");
    for (let k = 0; k < r.n; k++) coupe(P, xDe(k), r.y, r.c, (0.3 * k) / r.n);
    P.texte(xDe(r.n - 1) + 14, r.y - 9, String(r.n), { police: "titre", taille: 20, c: "gris", aligne: "left" });
  }
  // Les vingt-quatre de Djokovic, une à une.
  DJOKO.forEach(([x], k) => {
    const fin = k === 23;
    P.etape(fin ? "carillon" : "tic");
    coupe(P, x, RANGEES[0].y, "rose", 0);
    if (k === 0) P.texte(X0 - 6, RANGEES[0].y - 36, "Djokovic", { police: "sans", gras: true, taille: 17, c: "rose", aligne: "left" });
    if (fin) P.texte(x + 14, RANGEES[0].y - 10, "24", { police: "titre", taille: 26, c: "rose", aligne: "left" });
  });
};

// Ses coupes s'allument l'une après l'autre.
export const vie: Vie = vies.tour(DJOKO, { filtre: (p) => p.c === "rose", v: 5, ampl: 1.45 });
