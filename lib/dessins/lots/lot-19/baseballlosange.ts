/* 5c7dc8a6-9b8a-42cf-80ad-8652eb1e3a4d — Quel sport, surnommé le « passe-temps national » des États-Unis, se joue avec une batte et une balle, sur un terrain en forme de losange ? → Le baseball. Le terrain vu de derrière le marbre : une batte, une balle à coutures rouges, trois bases, puis le losange qui les relie s'allume en rose. */
import { aplat, lueur, poly, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "baseballlosange";

// Le losange, vu de derrière le marbre : plus large que haut.
const MARBRE: [number, number] = [150, 206];
const BASES: [number, number][] = [[240, 152], [150, 98], [60, 152]];
const COINS: [number, number][] = [MARBRE, ...BASES];
const CX = 150, CY = 152;
// La batte et la balle, à droite du terrain.
const [HX, HY, EX, EY] = [236, 226, 324, 146];
const BATTE: [number, number][] = (() => {
  const L = Math.hypot(EX - HX, EY - HY), [ux, uy] = [(EX - HX) / L, (EY - HY) / L], [nx, ny] = [-uy, ux];
  // Le manche fin, le fût qui s'épaissit, le bout arrondi.
  const profil: [number, number][] = [[0, 3.4], [4, 3.4], [6, 2.2], [40, 2.6], [70, 5.2], [100, 7], [112, 7], [116, 5], [118, 0]];
  const cote = (s: number) => profil.map(([u, w]): [number, number] => [HX + ux * u + nx * w * s, HY + uy * u + ny * w * s]);
  return [...cote(1), ...cote(-1).reverse()];
})();
const BX = 296, BY = 206, BR = 13;

export const dessin: Dessin = (P) => {
  // Le décor : les deux lignes de jeu, prolongées, et le monticule du lanceur.
  P.ligne(MARBRE[0], MARBRE[1], 20, 128, { pas: 3.4, r: 0.6, c: "vert" });
  P.ligne(MARBRE[0], MARBRE[1], 280, 128, { pas: 3.4, r: 0.6, c: "vert" });
  P.trace(Array.from({ length: 25 }, (_, k): [number, number] => [20 + (260 * k) / 24, 128 - 92 * Math.sin((Math.PI * k) / 24)]), { pas: 3.4, r: 0.6, c: "vert" });
  P.disque(CX, CY + 2, 5, { d: 1.6, r: 0.55, c: "pale" });
  // La batte.
  P.etape("goutte");
  aplat(P, BATTE, "orange", { d: 1.1, r: 0.7, fond: 0.35, bord: 1.6 });
  // La balle, et ses coutures.
  P.etape("goutte");
  P.bille(BX, BY, BR, "gris", 0);
  for (const s of [-1, 1])
    // Un arc d'un grand cercle voisin, gardé dans la balle.
    P.trace(Array.from({ length: 11 }, (_, k): [number, number] => {
      const a = -0.62 + (1.24 * k) / 10;
      return [BX + s * (BR * 1.55 - BR * 1.15 * Math.cos(a)), BY + BR * 1.15 * Math.sin(a)];
    }), { pas: 1.5, r: 0.8, c: "rouge", t0: 0.05, t1: 0.15 });
  // Les trois bases, une à une.
  for (const [x, y] of BASES) {
    P.etape("tic");
    aplat(P, poly(4, x, y, 6.5, Math.PI / 4), "encre", { d: 1.1, r: 0.7, fond: 0.6, bord: 1.5 });
  }
  // Le marbre, et le losange qui relie les quatre.
  P.etape("carillon");
  aplat(P, [[MARBRE[0] - 6.5, MARBRE[1] - 6], [MARBRE[0] + 6.5, MARBRE[1] - 6], [MARBRE[0] + 6.5, MARBRE[1]], [MARBRE[0], MARBRE[1] + 6.5], [MARBRE[0] - 6.5, MARBRE[1]]], "encre", { d: 1.1, r: 0.7, fond: 0.6, bord: 1.5 });
  P.trace(COINS, { ferme: true, pas: 2.3, r: 1.05, c: "rose", t0: 0, t1: 0.3 });
};

// La balle tourne sur elle-même ; une lueur fait le tour du losange, comme un coureur.
export const vie: Vie = (p, _i, t) => {
  if ((p.x - BX) ** 2 + (p.y - BY) ** 2 <= (BR + 1) ** 2) return [...tourne(p, BX, BY, t * 0.9), 1, 1];
  if (p.c === "rose") return [0, 0, lueur(p, CX, CY, t, -0.3, 0.9), 1];
  return [0, 0, 1, 1];
};
