/* f5b7b6f3-f260-427a-8023-6152a8c12072 — Comment appelle-t-on la représentation graphique d'une fonction mathématique dans un repère ? → Une courbe. Dans un repère, les points (x, f(x)) se posent un à un de gauche à droite, puis la courbe les relie d'un trait. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mathcourbe";

const OX = 38, OY = 206;
const f = (x: number) => 128 - 58 * Math.sin((x - 58) / 42);
// Les points posés : treize abscisses, de 21 en 21.
const XS = Array.from({ length: 13 }, (_, k) => 66 + k * 21);
const MARQUE = 3; // le point qu'on nomme (x, f(x))

export const dessin: Dessin = (P) => {
  // Le décor : le repère, ses deux axes et leurs flèches.
  P.ligne(OX - 8, OY, 336, OY, { pas: 2.6, r: 0.75, c: "gris" });
  P.ligne(OX, OY + 8, OX, 18, { pas: 2.6, r: 0.75, c: "gris" });
  P.trace([[330, OY - 5], [337, OY], [330, OY + 5]], { pas: 1.4, r: 0.7, c: "gris" });
  P.trace([[OX - 5, 25], [OX, 17], [OX + 5, 25]], { pas: 1.4, r: 0.7, c: "gris" });
  // Point par point : au-dessus de chaque x, la hauteur f(x).
  XS.forEach((x, k) => {
    P.etape("tic");
    const y = f(x);
    P.ligne(x, OY - 3, x, y + 5, { pas: 3.2, r: 0.45, c: "pale", t0: 0, t1: 0.08 });
    P.bille(x, y, 3.2, "encre", 0.06);
    if (k === MARQUE) P.texte(x, y - 18, "(x, f(x))", { police: "sans", gras: true, taille: 13, c: "encre" });
  });
  // La réponse : la courbe, d'un trait, de gauche à droite.
  P.etape("carillon");
  for (let x = 50; x <= 330; x += 1.1) P.point(x, f(x), 0.95, "rose", (0.35 * (x - 50)) / 280);
  P.texte(318, f(318) - 18, "courbe", { police: "sans", gras: true, taille: 18, c: "rose", aligne: "right" });
};

// Une lueur parcourt la courbe de gauche à droite, et allume chaque point au passage.
export const vie: Vie = vies.vague({ filtre: (p) => p.c === "rose" || p.c === "encre", v: 70, ampl: 0.8, large: 120 });
