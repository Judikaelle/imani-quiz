/* aacfb30d-6758-46fa-8d71-192c49deadf4 — Quel pays correspond à ce drapeau ? → Tchéquie. Le blanc puis le rouge de la Bohême se posent sur la hampe, et le triangle bleu ajouté en 1920 s'enfonce depuis la hampe jusqu'au milieu du drapeau. */
import { dansPoly, distBord, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "drapeautcheque";
// Proportions officielles 2:3 ; deux bandes égales ; le triangle part des deux coins de la hampe et pointe au milieu du drapeau.
const X0 = 76, Y0 = 26, H = 150, W = 1.5 * H, X1 = X0 + W, Y1 = Y0 + H, YM = Y0 + H / 2;
const TRIANGLE = [[X0, Y0], [X0 + W / 2, YM], [X0, Y1]];
const BLANC = rect(X0, Y0, X1, YM), ROUGE = rect(X0, YM, X1, Y1);
const horsTriangle = (x: number, y: number) => !dansPoly(x, y, TRIANGLE) && distBord(x, y, TRIANGLE) > 1.4;
export const dessin: Dessin = (P) => {
  // Le décor : la hampe, et le bord du drapeau.
  P.ligne(X0 - 6, Y0 - 10, X0 - 6, 228, { pas: 1.8, r: 1, c: "gris" });
  P.bille(X0 - 6, Y0 - 13, 3.5, "gris", 0);
  P.trace(rect(X0, Y0, X1, Y1), { ferme: true, pas: 3, r: 0.6, c: "pale" });
  // Le blanc de la Bohême, en haut.
  P.etape("goutte");
  P.semer((x, y) => dansPoly(x, y, BLANC) && horsTriangle(x, y), [X0, Y0, X1, YM], { d: 4.6, r: 0.55, c: "pale", proba: () => 0.6, t: (x) => (0.2 * (x - X0)) / W });
  P.ligne(X0, YM, X1, YM, { pas: 2.6, r: 0.5, c: "pale" });
  // Le rouge, en bas.
  P.etape("goutte");
  P.semer((x, y) => dansPoly(x, y, ROUGE) && horsTriangle(x, y), [X0, YM, X1, Y1], {
    d: 1.5,
    r: 0.75,
    c: "rouge",
    proba: (x, y) => 0.42 + 0.58 * Math.exp(-distBord(x, y, ROUGE) / 3),
    t: (x) => (0.2 * (x - X0)) / W,
  });
  // Le triangle bleu, ajouté en 1920 : c'est lui qui fait la Tchéquie.
  P.etape("carillon");
  P.semer((x, y) => dansPoly(x, y, TRIANGLE), [X0, Y0, X0 + W / 2, Y1], {
    d: 1.3,
    r: 0.78,
    c: "bleu",
    proba: (x, y) => 0.5 + 0.5 * Math.exp(-distBord(x, y, TRIANGLE) / 2.5),
    t: (x) => (0.25 * (x - X0)) / (W / 2),
  });
  P.texte(X0 + W / 4, Y1 + 30, "1920", { police: "titre", taille: 24, c: "bleu" });
};
// Le drapeau flotte : immobile contre la hampe, l'onde grandit vers le bord libre.
export const vie: Vie = (p, _i, t) => {
  if (p.x < X0 - 1) return [0, 0, 1, 1];
  const u = (p.x - X0) / W;
  return [0, 3.2 * u * Math.sin(t * 2.2 - (p.x - X0) * 0.035), 1, 1];
};
