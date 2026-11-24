/* 044d1cdc-adf5-47b8-9984-1932ae11e13a — Quel économiste et sociologue italien est à l'origine du principe empirique selon lequel environ 80 % des effets proviennent de 20 % des causes ? → Vilfredo Pareto. Dix personnes au-dessus de cent parcelles : deux, à l'aise, tiennent les quatre-vingts parcelles roses ; les huit autres se serrent sur les vingt qui restent. */
import { rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "ecopareto";
const SOL = 124;
const X0 = 31, PAS = 15, COTE = 12, Y0 = 133;
// Les deux qui possèdent, au large ; les huit autres, serrés en deux rangs.
const RICHES: [number, number][] = [[100, SOL], [180, SOL]];
const AUTRES: [number, number][] = [
  ...[0, 1, 2, 3].map((k): [number, number] => [278.5 + k * 15, SOL - 42]),
  ...[0, 1, 2, 3].map((k): [number, number] => [271 + k * 15, SOL]),
];
const personne = (P: Parameters<Dessin>[0], x: number, pied: number, c: "rose" | "gris") => {
  P.bille(x, pied - 33, 5, c, 0);
  const dx = (px: number) => Math.abs(px - x);
  // Le buste et les bras, puis les deux jambes.
  P.semer((px, py) => py >= pied - 26 && py <= pied && (py < pied - 11 ? dx(px) <= 6.5 - (py < pied - 23 ? 1.2 : 0) : dx(px) <= 4.6 && dx(px) >= 1), [x - 7, pied - 26, x + 7, pied], {
    d: 1.15,
    r: 0.75,
    c,
  });
};
// Une parcelle par case : vingt colonnes de cinq.
const parcelles = (P: Parameters<Dessin>[0], c0: number, c1: number, c: "rose" | "gris") => {
  for (let col = c0; col < c1; col++)
    for (let r = 0; r < 5; r++) {
      const x = X0 + col * PAS, y = Y0 + r * PAS;
      const t = 0.3 * ((col - c0) / Math.max(1, c1 - c0 - 1));
      P.trace(rect(x, y, x + COTE, y + COTE), { ferme: true, pas: 1.7, r: 0.75, c, t0: t, t1: t + 0.05 });
      for (const [a, b] of [[3.5, 4], [8.5, 5], [5, 8.5]]) P.point(x + a, y + b, 0.7, c, t + 0.05);
    }
};
export const dessin: Dessin = (P) => {
  // Le décor : le bord du champ.
  P.ligne(X0 - 4, SOL + 3, X0 + 20 * PAS + 1, SOL + 3, { pas: 3.4, r: 0.6, c: "pale" });
  // Les deux qui possèdent.
  RICHES.forEach(([x, y], k) => {
    P.etape("goutte");
    personne(P, x, y, "rose");
    if (k === 1) P.texte(140, 66, "20 % des gens", { police: "sans", gras: true, taille: 16, c: "rose" });
  });
  // Les huit autres, un par un.
  AUTRES.forEach(([x, y]) => {
    P.etape("tic");
    personne(P, x, y, "gris");
  });
  // Leurs vingt parcelles.
  P.etape("souffle");
  parcelles(P, 16, 20, "gris");
  // Les quatre-vingts des deux premiers.
  P.etape("carillon");
  parcelles(P, 0, 16, "rose");
  P.texte(X0 + 8 * PAS - 1.5, 224, "80 % des terres", { police: "sans", gras: true, taille: 16, c: "rose" });
};
// Les huit se bousculent sur leur bout de champ ; une lueur parcourt les terres des deux.
export const vie: Vie = (p, _i, t) => {
  if (p.e >= 3 && p.e <= 10) return [0.9 * Math.sin(t * 2.3 + p.e * 1.9), 0.5 * Math.sin(t * 3.1 + p.e * 2.7), 1, 1];
  if (p.e === 12) {
    const u = p.x - (((t * 80) % 340) - 20);
    return [0, 0, 1 + 0.5 * Math.exp(-(u * u) / 160), 1];
  }
  return [0, 0, 1, 1];
};
