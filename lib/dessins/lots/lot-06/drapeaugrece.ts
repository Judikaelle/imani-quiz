/* 5f2c6659-5250-4a4b-a375-a74c8705d795 — Quel pays correspond à ce drapeau ? → Grèce. Le drapeau grec se pose sur sa hampe : neuf bandes bleues et blanches comptées une à une, puis le canton bleu et sa croix blanche, du côté de la hampe. */
import { aplat, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "drapeaugrece";
// Proportions officielles 2:3 ; neuf bandes égales ; le canton fait cinq bandes de côté, la croix une bande de large.
const S = 17, X0 = 92, Y0 = 36, H = 9 * S, W = 1.5 * H, X1 = X0 + W, Y1 = Y0 + H, C = 5 * S;
const dansCanton = (x: number, y: number) => x >= X0 && x <= X0 + C && y >= Y0 && y <= Y0 + C;
const dansCroix = (x: number, y: number) => (y >= Y0 + 2 * S && y <= Y0 + 3 * S) || (x >= X0 + 2 * S && x <= X0 + 3 * S);
export const dessin: Dessin = (P) => {
  // Le décor : la hampe, et le bord du drapeau.
  P.ligne(X0 - 6, Y0 - 10, X0 - 6, 226, { pas: 1.8, r: 1, c: "gris" });
  P.bille(X0 - 6, Y0 - 13, 3.5, "gris", 0);
  P.trace(rect(X0, Y0, X1, Y1), { ferme: true, pas: 3, r: 0.6, c: "pale" });
  // Les neuf bandes, de haut en bas : bleue, blanche, bleue… bleue.
  for (let k = 0; k < 9; k++) {
    P.etape("tic");
    const g = k < 5 ? X0 + C : X0, y = Y0 + k * S;
    if (k % 2 === 0) aplat(P, rect(g, y, X1, y + S), "bleu", { d: 1.3, r: 0.75, fond: 0.45, bord: 2.5, t: (x) => (0.15 * (x - g)) / (X1 - g) });
    else P.semer(() => true, [g + 2, y + 3, X1 - 2, y + S - 3], { d: 5, r: 0.5, c: "pale", proba: () => 0.5 });
  }
  P.texte(X1 + 14, Y0 + 4.5 * S, "9", { police: "titre", taille: 22, c: "gris" });
  // Le canton bleu, et sa croix blanche.
  P.etape("carillon");
  P.semer((x, y) => dansCanton(x, y) && !dansCroix(x, y), [X0, Y0, X0 + C, Y0 + C], {
    d: 1.25,
    r: 0.8,
    c: "bleu",
    proba: (x, y) => (!dansCroix(x, y) && [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].every(([a, b]) => dansCanton(x + a, y + b) && !dansCroix(x + a, y + b)) ? 0.55 : 1),
  });
};
// Le drapeau flotte : immobile contre la hampe, l'onde grandit vers le bord libre.
export const vie: Vie = (p, _i, t) => {
  if (p.x < X0 - 1) return [0, 0, 1, 1];
  const u = (p.x - X0) / W;
  return [0, 3.2 * u * Math.sin(t * 2.2 - (p.x - X0) * 0.035), 1, 1];
};
