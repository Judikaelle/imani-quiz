/* 4d78177c-1b70-464c-beab-1bdfed38b9fb — Quel pays correspond à ce drapeau ? → Islande. Le drapeau islandais à ses proportions officielles (18 × 25) : le fond bleu, puis la croix blanche décalée vers la hampe, puis la croix rouge qui s'y pose. */
import { rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "drapeauislande";
// Proportions officielles 18:25 ; en unités : carrés bleus de 7 côté hampe, croix blanche de 4, croix rouge de 2.
const U = 7.6, X0 = 86, Y0 = 34, W = 25 * U, H = 18 * U, X1 = X0 + W, Y1 = Y0 + H;
// Une croix de largeur `l` unités, centrée sur la 9e unité dans les deux sens : ses bornes, calculées sans polygone.
const croix = (l: number) => ({ a: (9 - l / 2) * U, b: (9 + l / 2) * U });
const BLANCHE = croix(4), ROUGE = croix(2);
/** La distance au bord de la croix, positive dedans, négative dehors (barre verticale et barre horizontale). */
const dansCroix = (x: number, y: number, { a, b }: { a: number; b: number }) => {
  const dv = Math.min(x - (X0 + a), X0 + b - x, y - Y0, Y1 - y);
  const dh = Math.min(y - (Y0 + a), Y0 + b - y, x - X0, X1 - x);
  return Math.max(dv, dh);
};
/** La distance au bord du carré bleu qui contient (x, y), entre le bord du drapeau et la croix blanche. */
const dansBleu = (x: number, y: number) => {
  const [g, d] = [X0 + BLANCHE.a, X0 + BLANCHE.b], [h, bas] = [Y0 + BLANCHE.a, Y0 + BLANCHE.b];
  const dx = x < g ? Math.min(x - X0, g - x) : x > d ? Math.min(x - d, X1 - x) : -1;
  const dy = y < h ? Math.min(y - Y0, h - y) : y > bas ? Math.min(y - bas, Y1 - y) : -1;
  return Math.min(dx, dy);
};
export const dessin: Dessin = (P) => {
  // Le décor : la hampe, et le bord du drapeau.
  P.ligne(X0 - 6, Y0 - 10, X0 - 6, 228, { pas: 1.8, r: 1, c: "gris" });
  P.bille(X0 - 6, Y0 - 13, 3.5, "gris", 0);
  P.trace(rect(X0, Y0, X1, Y1), { ferme: true, pas: 3, r: 0.6, c: "pale" });
  // Le fond bleu : quatre carrés, deux grands côté libre.
  P.etape("souffle");
  // (ni dans la croix blanche, ni à moins de 1,4 de ses bords)
  P.semer((x, y) => dansCroix(x, y, BLANCHE) <= -1.4, [X0, Y0, X1, Y1], {
    d: 1.3,
    r: 0.8,
    c: "indigo",
    proba: (x, y) => 0.55 + 0.45 * Math.exp(-dansBleu(x, y) / 3),
    t: (x) => (0.25 * (x - X0)) / W,
  });
  // La croix blanche, décalée vers la hampe.
  P.etape("goutte");
  P.semer((x, y) => dansCroix(x, y, BLANCHE) > 0 && dansCroix(x, y, ROUGE) <= 0, [X0, Y0, X1, Y1], { d: 4.2, r: 0.55, c: "pale", proba: () => 0.6, t: (x) => (0.2 * (x - X0)) / W });
  P.trace(rect(X0 + BLANCHE.a, Y0, X0 + BLANCHE.b, Y1), { ferme: true, pas: 2.6, r: 0.5, c: "pale" });
  P.trace(rect(X0, Y0 + BLANCHE.a, X1, Y0 + BLANCHE.b), { ferme: true, pas: 2.6, r: 0.5, c: "pale" });
  // La croix rouge, posée dans la blanche.
  P.etape("carillon");
  P.semer((x, y) => dansCroix(x, y, ROUGE) > 0, [X0, Y0, X1, Y1], {
    d: 1.3,
    r: 0.78,
    c: "rouge",
    proba: (x, y) => 0.5 + 0.5 * Math.exp(-dansCroix(x, y, ROUGE) / 2),
    t: (x, y) => 0.25 * Math.min(Math.abs(x - (X0 + 9 * U)), Math.abs(y - (Y0 + 9 * U))) / (16 * U),
  });
};
// Le drapeau flotte : immobile contre la hampe, l'onde grandit vers le bord libre.
export const vie: Vie = (p, _i, t) => {
  if (p.x < X0 - 1) return [0, 0, 1, 1];
  const u = (p.x - X0) / W;
  return [0, 3.2 * u * Math.sin(t * 2.2 - (p.x - X0) * 0.035), 1, 1];
};
