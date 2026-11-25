/* 895ac02e-082e-468f-8684-e01c803d1655 — Quel principe physique énonce que tout corps plongé dans un fluide subit une force verticale dirigée vers le haut, égale au poids du volume de fluide déplacé ? → Le principe d'Archimède. Le même acier, deux fois : un lingot plein coule au fond, une coque creuse flotte ; l'eau qu'elle écarte pousse vers le haut. */
import { dansPoly, distBord, rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "archimedeacier";

const SURFACE = 100, FOND = 214;
// La coque : un pont, une quille, et de l'air dedans.
const COQUE: [number, number][] = [[166, 78], [294, 78], [280, 124], [182, 124]];
const PIVOT: [number, number] = [230, SURFACE];
const LINGOT = rect(48, 190, 112, FOND);

export const dessin: Dessin = (P) => {
  // Le décor : le fond.
  P.ligne(20, FOND + 2, 340, FOND + 2, { pas: 3.4, r: 0.6, c: "pale" });
  // L'eau, partout sauf là où la coque l'écarte.
  P.etape("souffle");
  P.ligne(20, SURFACE, 164, SURFACE, { pas: 2.2, r: 0.8, c: "bleu" });
  P.ligne(296, SURFACE, 340, SURFACE, { pas: 2.2, r: 0.8, c: "bleu" });
  P.semer((x, y) => y > SURFACE + 2 && !dansPoly(x, y, COQUE) && !dansPoly(x, y, LINGOT), [20, SURFACE, 340, FOND], {
    d: 3.4,
    r: 0.75,
    c: "bleu",
    proba: (x, y) => (dansPoly(x, y - 3, COQUE) || dansPoly(x + 3, y, COQUE) || dansPoly(x - 3, y, COQUE) ? 1 : 0.6),
    t: (_x, y) => (0.3 * (y - SURFACE)) / (FOND - SURFACE),
  });
  // Un lingot d'acier plein : il coule.
  P.etape("goutte");
  P.trace(LINGOT, { ferme: true, pas: 1.4, r: 0.9, c: "encre" });
  P.semer((x, y) => dansPoly(x, y, LINGOT), [48, 190, 112, FOND], { d: 1.5, r: 0.65, c: "gris" });
  // Le même acier en coque creuse : il flotte.
  P.etape("goutte");
  P.trace(COQUE, { ferme: true, pas: 1.4, r: 0.95, c: "encre", t0: 0, t1: 0.3 });
  P.semer((x, y) => dansPoly(x, y, COQUE) && distBord(x, y, COQUE) < 4.5, [166, 78, 294, 124], { d: 1.5, r: 0.65, c: "gris", t0: 0.1, t1: 0.3 });
  P.trace([[200, 78], [200, 62], [248, 62], [248, 78]] as const, { pas: 1.6, r: 0.8, c: "encre", t0: 0.2, t1: 0.35 });
  P.semer((x, y) => x > 256 && x < 266 && y > 50 && y < 78, [256, 50, 266, 78], { d: 1.6, r: 0.6, c: "gris" });
  // La poussée de l'eau écartée, vers le haut.
  P.etape("carillon");
  P.ligne(230, 196, 230, 138, { pas: 2.2, r: 1.1, c: "rose", t0: 0.1, t1: 0.3 });
  for (const s of [-1, 1]) P.ligne(230, 136, 230 + 9 * s, 148, { pas: 2, r: 1.1, c: "rose", t0: 0.3, t1: 0.35 });
  P.texte(240, 172, "Archimède", { police: "sans", gras: true, taille: 16, c: "rose", aligne: "left" });
};

// La coque tangue autour de sa ligne de flottaison ; l'eau ondule ; le lingot ne bouge pas.
export const vie: Vie = vies.selon(
  [(p) => p.e === 3, vies.balance(PIVOT[0], PIVOT[1], { ampl: 0.03, v: 1.1 })],
  [(p) => p.c === "rose", (p, _i, t) => [0, -2 * Math.max(0, Math.sin(t * 2.2)), 1, 1]],
  [(p) => p.c === "bleu", (p, _i, t) => [0, 1.3 * Math.exp(-(p.y - SURFACE) / 30) * Math.sin(t * 1.6 + p.x * 0.05), 1, 1]],
);
