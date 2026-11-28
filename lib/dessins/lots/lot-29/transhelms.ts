/* 7a25b818-5021-4983-b3dc-301d6c8cde3c — Quelle militante américaine a créé en 1999 le drapeau des fiertés trans, aux bandes bleu clair, rose et blanche ? → Monica Helms. Le drapeau se pose bande par bande, bleu clair, rose, blanc, rose, bleu clair, puis fait des demi-tours et reste le même à l'envers. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "transhelms";

const X0 = 105, X1 = 255, Y0 = 46, H = 100, Y1 = Y0 + H, B = H / 5;
const CX = (X0 + X1) / 2, CY = (Y0 + Y1) / 2;
// De haut en bas : bleu clair, rose, blanc, rose, bleu clair.
const BANDES: (Couleur | null)[] = ["bleu", "rose", null, "rose", "bleu"];

/** Une bande, semée de gauche à droite, serrée à ses bords. */
function bande(P: Pinceau, y0: number, y1: number, c: Couleur) {
  P.semer(() => true, [X0, y0, X1, y1], {
    d: 1.4,
    r: 0.75,
    c,
    proba: (x, y) => 0.45 + 0.55 * Math.exp(-Math.min(x - X0, X1 - x, y - y0, y1 - y) / 2.2),
    t: (x) => (0.22 * (x - X0)) / (X1 - X0),
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : le bord du drapeau, pour que la bande blanche ait ses limites.
  P.trace(
    [
      [X0, Y0],
      [X1, Y0],
      [X1, Y1],
      [X0, Y1],
    ],
    { ferme: true, pas: 2.4, r: 0.55, c: "gris" },
  );
  BANDES.forEach((c, k) => {
    P.etape(k === 4 ? "carillon" : "goutte");
    const [y0, y1] = [Y0 + k * B, Y0 + (k + 1) * B];
    if (c) bande(P, y0, y1, c);
    // Le blanc, au centre : un semis très léger.
    else P.semer(() => true, [X0 + 1, y0 + 1, X1 - 1, y1 - 1], { d: 4.2, r: 0.5, c: "pale", t: (x) => (0.22 * (x - X0)) / (X1 - X0) });
    if (k === 4) P.texte(CX, Y1 + 66, "Monica Helms, 1999", { police: "sans", gras: true, taille: 16, c: "rose" });
  });
};

// Un demi-tour, puis une pause : à l'envers, le drapeau est le même.
export const vie: Vie = (p, _i, t) => {
  const u = (t % 7) / 2.4;
  if (u >= 1) return [0, 0, 1, 1];
  const a = Math.PI * (0.5 - 0.5 * Math.cos(Math.PI * u));
  const [dx, dy] = [p.x - CX, p.y - CY];
  return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
};
