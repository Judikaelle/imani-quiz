/* 5d9444de-cc83-4e4b-9e47-aa4f2b4786b3 — Quel pays correspond à ce drapeau ? → Belgique. Sur sa hampe, aux proportions officielles 13 : 15, le drapeau se pose bande par bande, debout : le noir contre la hampe, puis le jaune, puis le rouge. */
import { distBord, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur } from "@/lib/dessins/planche";
export const nom = "drapeaubelgique";

// Proportions officielles 13 : 15 (hauteur : largeur) ; trois bandes verticales égales.
const H = 156, W = (H * 15) / 13, X0 = 96, Y0 = 26, X1 = X0 + W, Y1 = Y0 + H;
const BANDES: { c: Couleur; d: number; r: number; fond: number }[] = [
  { c: "encre", d: 1.3, r: 0.8, fond: 0.62 },
  { c: "jaune", d: 1.4, r: 0.78, fond: 0.5 },
  { c: "rouge", d: 1.4, r: 0.78, fond: 0.5 },
];

export const dessin: Dessin = (P) => {
  // Le décor : la hampe, et le bord du drapeau.
  P.ligne(X0 - 6, Y0 - 10, X0 - 6, 228, { pas: 1.8, r: 1, c: "gris" });
  P.bille(X0 - 6, Y0 - 13, 3.5, "gris", 0);
  P.trace(rect(X0, Y0, X1, Y1), { ferme: true, pas: 3, r: 0.6, c: "pale" });
  // Les trois bandes, debout, depuis la hampe : le noir, le jaune, le rouge.
  BANDES.forEach(({ c, d, r, fond }, k) => {
    P.etape(k === 2 ? "carillon" : "goutte");
    const a = X0 + (k * W) / 3, b = X0 + ((k + 1) * W) / 3;
    const bande = rect(a + 0.8, Y0, b - 0.8, Y1);
    P.semer(() => true, [a + 0.8, Y0, b - 0.8, Y1], {
      d,
      r,
      c,
      proba: (x, y) => fond + (1 - fond) * Math.exp(-distBord(x, y, bande) / 3),
      t: (_x, y) => (0.3 * (y - Y0)) / H,
    });
    if (k === 2) P.texte((X0 + X1) / 2, Y1 + 30, "Belgique", { police: "sans", gras: true, taille: 18, c: "rose" });
  });
};

// Le drapeau flotte : immobile contre la hampe, l'onde grandit vers le bord libre.
export const vie: Vie = (p, _i, t) => {
  if (p.x < X0 - 1 || p.y > Y1 + 2) return [0, 0, 1, 1];
  const u = (p.x - X0) / W;
  return [0, 3.2 * u * Math.sin(t * 2.2 - (p.x - X0) * 0.035), 1, 1];
};
