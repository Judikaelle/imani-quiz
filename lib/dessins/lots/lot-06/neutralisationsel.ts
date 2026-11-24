/* f2a37937-5614-4cfa-83a0-d3aadf27c163 — Comment appelle-t-on la réaction chimique entre un acide et une base, produisant de l'eau et un sel ? → Une réaction de neutralisation. Une goutte d'acide et une goutte de base donnent une goutte d'eau et un petit tas de cristaux de sel. */
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
import { dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "neutralisationsel";
const Y = 112, R = 20;
const ACIDE = 50, BASE = 124, EAU = 236;
// Les cristaux de sel : de petits cubes en tas.
const SEL: [number, number][] = [[296, 124], [314, 124], [332, 124], [305, 108], [323, 108], [314, 92]];
const C = 7;
/** Une goutte : ronde en bas, pointue en haut. */
const dansGoutte = (cx: number) => (x: number, y: number) => {
  if (dist(x, y, cx, Y) <= R) return true;
  const pointe = Y - 2.3 * R;
  if (y < pointe || y > Y) return false;
  const u = (y - pointe) / (Y - pointe);
  return Math.abs(x - cx) <= R * Math.sin((u * Math.PI) / 2) ** 1.4;
};
function goutte(P: Pinceau, cx: number, c: Couleur) {
  const d = dansGoutte(cx);
  P.semer(d, [cx - R, Y - 2.3 * R, cx + R, Y + R], {
    d: 1.3,
    r: (x, y) => 0.55 + 0.5 * Math.min(1, dist(x, y, cx - 7, Y - 8) / 30),
    c,
    proba: (x, y) => (!d(x + 2.4, y) || !d(x - 2.4, y) || !d(x, y + 2.4) || !d(x, y - 2.4) ? 1 : Math.min(1, 0.15 + dist(x, y, cx - 7, Y - 8) / 34)),
    t: (_x, y) => (0.25 * (y - (Y - 2.3 * R))) / (3.3 * R),
  });
}
function plus(P: Pinceau, x: number) {
  P.ligne(x - 7, Y - 4, x + 7, Y - 4, { pas: 2, r: 1, c: "gris" });
  P.ligne(x, Y - 11, x, Y + 3, { pas: 2, r: 1, c: "gris" });
}
export const dessin: Dessin = (P) => {
  // Le décor : la table où tout se pose.
  P.ligne(22, Y + R + 6, 338, Y + R + 6, { pas: 3.4, r: 0.6, c: "pale" });
  P.etape("goutte");
  goutte(P, ACIDE, "rouge");
  P.etape("goutte");
  plus(P, (ACIDE + BASE) / 2);
  goutte(P, BASE, "violet");
  P.texte((ACIDE + BASE) / 2, 162, "acide + base", { police: "sans", gras: true, taille: 15, c: "encre" });
  P.etape("souffle");
  P.ligne(162, Y - 4, 202, Y - 4, { pas: 2.2, r: 1.1, c: "gris" });
  P.ligne(202, Y - 4, 194, Y - 10, { pas: 2, r: 1.1, c: "gris" });
  P.ligne(202, Y - 4, 194, Y + 2, { pas: 2, r: 1.1, c: "gris" });
  P.etape("goutte");
  goutte(P, EAU, "bleu");
  // Le sel, et ce que la réaction a produit.
  P.etape("carillon");
  plus(P, 268);
  SEL.forEach(([x, y], k) => {
    const p = [[x - C, y - C], [x + C, y - C], [x + C, y + C], [x - C, y + C]] as const;
    P.trace(p, { ferme: true, pas: 1.6, r: 0.75, c: "encre", t0: 0.03 * k, t1: 0.03 * k + 0.1 });
    P.semer(() => true, [x - C + 2, y - C + 2, x + C - 2, y + C - 2], { d: 3, r: 0.5, c: "gris", proba: () => 0.5 });
  });
  P.texte(286, 162, "eau + sel", { police: "sans", gras: true, taille: 15, c: "rose" });
};
// L'acide et la base penchent l'une vers l'autre ; la goutte d'eau respire, les cristaux brillent tour à tour.
export const vie: Vie = (p, _i, t) => {
  const s = Math.sin(t * 1.8);
  if (p.c === "rouge") return [1.6 * s, 0, 1, 1];
  if (p.c === "violet") return [-1.6 * s, 0, 1, 1];
  if (p.c === "bleu") { const k = 0.03 * Math.sin(t * 1.4); return [(p.x - EAU) * k, (p.y - Y) * k, 1, 1]; }
  if (p.x > 285 && p.y < Y + R && p.e > 0) {
    let k = 0, m = Infinity;
    SEL.forEach(([x, y], j) => { const d = dist(p.x, p.y, x, y); if (d < m) { m = d; k = j; } });
    return [0, 0, k === Math.floor(t * 2) % SEL.length ? 1.6 : 1, 1];
  }
  return [0, 0, 1, 1];
};
