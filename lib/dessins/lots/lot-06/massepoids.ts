/* 0baa2062-f00f-4b56-a659-c575d71e6cb6 — Quelle est la différence fondamentale entre la masse et le poids d'un objet ? → La masse ne dépend pas du lieu ; le poids est une force, qui varie avec la pesanteur. Le même bloc de douze billes pend à un ressort sur la Terre puis sur la Lune : la masse est la même, le ressort s'étire bien moins là-haut. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "massepoids";

const HAUT = 30, REPOS = 22, LARG = 40, H_BLOC = 32;
// Les deux lieux : x du ressort, allongement (la pesanteur lunaire est environ six fois plus faible).
const LIEUX = [
  { x: 92, allonge: 96 },
  { x: 268, allonge: 16 },
] as const;
const bas = (k: number) => HAUT + REPOS + LIEUX[k].allonge;
const SOL = { cy: 410, R: 210 };

function ressort(P: Pinceau, x: number, y0: number, y1: number) {
  const SPIRES = 9;
  const pts: [number, number][] = [[x, y0], [x, y0 + 4]];
  for (let k = 0; k < SPIRES * 2; k++) pts.push([x + (k % 2 ? -8 : 8), y0 + 4 + ((k + 0.5) * (y1 - y0 - 8)) / (SPIRES * 2)]);
  pts.push([x, y1 - 4], [x, y1]);
  P.trace(pts, { pas: 1.6, r: 0.75, c: "rose", t0: 0, t1: 0.25 });
}
function bloc(P: Pinceau, x: number, y: number) {
  P.ligne(x, y, x, y + 6, { pas: 1.6, r: 0.8, c: "encre" });
  const y0 = y + 6;
  P.trace([[x - LARG / 2, y0], [x + LARG / 2, y0], [x + LARG / 2, y0 + H_BLOC], [x - LARG / 2, y0 + H_BLOC]], { ferme: true, pas: 1.8, r: 0.85, c: "encre", t0: 0, t1: 0.15 });
  // Douze billes : la même masse, partout.
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) P.bille(x - 13.5 + i * 9, y0 + 7 + j * 9, 3.2, "encre", 0.15 + 0.01 * (i * 3 + j));
}
function sol(P: Pinceau, cx: number, c: (x: number, y: number) => Couleur, x0: number, x1: number) {
  // Le sol se lit par sa courbe : serré à la surface, quelques grains dessous.
  const dedans = (x: number, y: number) => x > x0 && x < x1 && Math.hypot(x - cx, y - SOL.cy) < SOL.R;
  P.semer(dedans, [x0, SOL.cy - SOL.R, x1, 240], { d: 1.6, r: 0.7, c, proba: (x, y) => 0.04 + 0.96 * Math.exp(-(SOL.R - Math.hypot(x - cx, y - SOL.cy)) / 2.2) });
  const arc: [number, number][] = [];
  for (let x = x0; x <= x1; x += 2) arc.push([x, SOL.cy - Math.sqrt(SOL.R ** 2 - (x - cx) ** 2)]);
  P.trace(arc, { pas: 2, r: 0.85, c: c(0, 0), t0: 0, t1: 0.2 });
}

export const dessin: Dessin = (P) => {
  // Le décor : les deux potences.
  LIEUX.forEach(({ x }) => {
    P.ligne(x - 40, HAUT - 4, x + 40, HAUT - 4, { pas: 2.4, r: 0.8, c: "gris" });
    P.ligne(x - 40, HAUT - 4, x - 40, 203, { pas: 3, r: 0.7, c: "pale" });
  });
  // La Terre, puis la Lune et ses cratères.
  P.etape("souffle");
  sol(P, LIEUX[0].x, (x, y) => (x && y && P.rng() < 0.3 ? "vert" : "bleu"), 14, 176);
  P.texte(LIEUX[0].x, 228, "Terre", { police: "sans", gras: true, taille: 14, c: "bleu" });
  P.etape("souffle");
  sol(P, LIEUX[1].x, () => "gris", 184, 346);
  for (const [x, y, r] of [[226, 214, 5], [296, 222, 4], [318, 210, 3]]) P.cercle(x, y, r, { pas: 1.8, r: 0.6, c: "gris" });
  P.texte(LIEUX[1].x, 228, "Lune", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Le même bloc, deux fois.
  LIEUX.forEach((_, k) => {
    P.etape("goutte");
    bloc(P, LIEUX[k].x, bas(k));
  });
  // Les ressorts : le poids. Sur la Lune, il tire à peine.
  P.etape("goutte");
  ressort(P, LIEUX[0].x, HAUT - 4, bas(0));
  P.etape("carillon");
  ressort(P, LIEUX[1].x, HAUT - 4, bas(1));
};

// Chaque bloc oscille au bout de son ressort ; le ressort suit, immobile à son crochet.
const oscille: Vie = (p, _i, t) => {
  const k = p.x < 180 ? 0 : 1;
  const a = 2.4 * Math.sin(t * 2.2);
  if (p.c === "rose") return [0, (a * (p.y - (HAUT - 4))) / (bas(k) - HAUT + 4), 1, 1];
  return [0, a, 1, 1];
};
export const vie: Vie = vies.selon([(p) => p.c === "rose" || (p.c === "encre" && p.e >= 3), oscille]);
