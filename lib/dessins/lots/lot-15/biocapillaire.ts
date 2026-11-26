/* 8446efcc-aedd-4ae9-8825-eb5275c22913 — Quelle particularité de paroi des capillaires sanguins permet les échanges de gaz et de nutriments avec les tissus ? → Une paroi d'une seule couche de cellules. Un capillaire en coupe : les globules rouges y passent en file, l'oxygène traverse vers les cellules d'autour, et la paroi se pose cellule après cellule — une seule épaisseur, aplatie. */
import { forme, poly, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "biocapillaire";

// Le tube : la paroi du haut part de y = 86 vers le haut, celle du bas de y = 150 vers le bas.
const HAUT = 86, BAS = 150, X0 = 26, X1 = 334, N = 4;
const LCELL = (X1 - X0) / N;
// Une cellule de la paroi : un fuseau plat, renflé là où est son noyau.
const epais = (x: number, xc: number) => 3.2 + 6.5 * Math.exp(-(((x - xc) / 15) ** 2));
const CELLULES: { x0: number; x1: number; xc: number; s: 1 | -1 }[] = [
  ...Array.from({ length: N }, (_, k) => ({ x0: X0 + k * LCELL + 1, x1: X0 + (k + 1) * LCELL - 1, xc: X0 + (k + 0.45) * LCELL, s: -1 as const })),
  ...Array.from({ length: N }, (_, k) => ({ x0: X0 + k * LCELL + 1, x1: X0 + (k + 1) * LCELL - 1, xc: X0 + (k + 0.6) * LCELL, s: 1 as const })),
];
function cellule(P: Pinceau, { x0, x1, xc, s }: (typeof CELLULES)[number]) {
  const y0 = s < 0 ? HAUT : BAS;
  // Les bouts s'effilent pour que les jointures se voient.
  const h = (x: number) => epais(x, xc) * Math.min(1, (x - x0) / 5, (x1 - x) / 5);
  const dedans = (x: number, y: number) => x > x0 && x < x1 && (s < 0 ? y <= y0 && y >= y0 - h(x) : y >= y0 && y <= y0 + h(x));
  forme(P, dedans, [x0, y0 - 12, x1, y0 + 12], "encre", { d: 1.05, r: 0.62, fond: 0.35, e: 1.2, t0: 0, t1: 0.15 });
  // Le noyau, dans le renflement.
  P.semer((x, y) => ((x - xc) / 7) ** 2 + ((y - (y0 + s * 4.2)) / 2.4) ** 2 <= 1, [xc - 7, y0 + s * 4.2 - 3, xc + 7, y0 + s * 4.2 + 3], { d: 0.9, r: 0.65, c: "indigo", t0: 0.1, t1: 0.2 });
}
// Les globules rouges, qui passent à peine.
const GLOBULES = [92, 180, 268];
const dansGlobule = (x: number, y: number, gx: number) => ((x - gx) / 15) ** 2 + ((y - 118) / 26) ** 2 <= 1;
// Les chemins de l'oxygène, du sang vers les cellules d'autour.
const O2 = [128, 224, 306];

export const dessin: Dessin = (P) => {
  // Le décor : les cellules du tissu, au-dessus et au-dessous.
  for (let k = 0; k < 6; k++) {
    P.trace(poly(6, 46 + k * 54, 40, 27, Math.PI / 6), { ferme: true, pas: 3.2, r: 0.55, c: "pale" });
    P.disque(46 + k * 54, 40, 5, { d: 2, r: 0.6, c: "pale" });
  }
  // Les globules rouges, en file.
  P.etape("souffle");
  for (const gx of GLOBULES)
    forme(P, (x, y) => dansGlobule(x, y, gx), [gx - 15, 92, gx + 15, 144], (x, y) => (((x - gx) / 15) ** 2 + ((y - 118) / 26) ** 2 < 0.3 ? "rose" : "rouge"), { d: 1.3, r: 0.75, fond: 0.4, e: 2.2 });
  // L'oxygène sort, traverse la paroi, et gagne les cellules.
  P.etape("goutte");
  for (const x of O2) {
    for (let y = 104; y >= 58; y -= 4.5) P.point(x, y, 1.15, "bleu", (0.3 * (104 - y)) / 46);
    for (const s of [-1, 1]) P.ligne(x, 56, x + s * 5, 63, { pas: 1.6, r: 0.9, c: "bleu" });
  }
  P.texte(O2[2] + 16, 66, "O₂", { police: "sans", gras: true, taille: 14, c: "bleu" });
  // La paroi, cellule après cellule.
  CELLULES.forEach((c, k) => {
    P.etape(k === CELLULES.length - 1 ? "carillon" : "tic");
    cellule(P, c);
    if (k === CELLULES.length - 1) P.texte(180, 190, "une seule couche de cellules", { police: "sans", gras: true, taille: 15, c: "rose" });
  });
};

// Le sang avance un peu, recule un peu ; l'oxygène monte vers les cellules.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1) return [3.5 * Math.sin(t * 1.3), 0, 1, 1];
  if (p.e === 2) return [0, -2.2 * Math.sin(t * 2), 1, 1];
  return [0, 0, 1, 1];
};
