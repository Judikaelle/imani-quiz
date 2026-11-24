/* 9245e06e-4801-44c7-9ff4-5c573da32a7f — Qu'est-ce qui explique les marées océaniques sur Terre ? → L'attraction gravitationnelle de la Lune et du Soleil. La Lune, toute proche, tire l'eau de la Terre en deux bosses ; le Soleil, au loin, s'aligne avec elle, et les bosses s'allongent : les grandes marées. */
import { dist, sphere, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mareelune";

const TX = 190, TY = 116, TR = 27;
const LX = 312, LY = TY, LR = 13;
// L'eau : l'ovale que tire la Lune, puis celui des grandes marées.
const EAU = { rx: 50, ry: 34 };
const VIVE = { rx: 68, ry: 34 };
const dansOvale = (x: number, y: number, o: { rx: number; ry: number }) => ((x - TX) / o.rx) ** 2 + ((y - TY) / o.ry) ** 2 <= 1;

export const dessin: Dessin = (P) => {
  // Le décor : l'axe où les trois s'alignent.
  P.ligne(20, TY, 340, TY, { pas: 4, r: 0.5, c: "pale" });
  // La Terre.
  P.etape("souffle");
  sphere(P, TX, TY, TR - 1, "vert", "bleu", { d: 2 });
  P.cercle(TX, TY, TR, { pas: 1.5, r: 0.85, c: "encre", t0: 0, t1: 0.2 });
  // La Lune, tout près.
  P.etape("goutte");
  sphere(P, LX, LY, LR, "gris", "encre", { d: 1.3 });
  P.cercle(LX, LY, LR, { pas: 1.4, r: 0.7, c: "gris" });
  P.texte(LX, LY + 30, "Lune", { police: "sans", gras: true, taille: 14, c: "gris" });
  // Elle tire l'eau : une bosse vers elle, une à l'opposé.
  P.etape("souffle");
  P.semer((x, y) => dansOvale(x, y, EAU) && dist(x, y, TX, TY) > TR + 2, [TX - EAU.rx, TY - EAU.ry, TX + EAU.rx, TY + EAU.ry], {
    d: 1.7,
    r: 0.65,
    c: "bleu",
    proba: (x, y) => (dansOvale(x, y, { rx: EAU.rx - 3, ry: EAU.ry - 3 }) ? 0.6 : 1),
    t: (x) => (0.3 * Math.abs(x - TX)) / EAU.rx,
  });
  // Le Soleil, loin, sur la même ligne.
  P.etape("goutte");
  P.semer((x, y) => dist(x, y, -150, TY) <= 176, [0, 0, 28, 240], { d: 1.8, r: (x) => 0.6 + 0.5 * (x / 28), c: (x, y) => (dist(x, y, -150, TY) > 168 ? "orange" : "jaune") });
  for (let k = -3; k <= 3; k++) {
    const a = k * 0.11;
    P.ligne(-150 + 184 * Math.cos(a), TY + 184 * Math.sin(a), -150 + 200 * Math.cos(a), TY + 200 * Math.sin(a), { pas: 2.2, r: 0.9, c: "orange" });
  }
  // Leurs forces s'additionnent : les bosses s'allongent.
  P.etape("carillon");
  P.semer((x, y) => dansOvale(x, y, VIVE) && !dansOvale(x, y, EAU), [TX - VIVE.rx, TY - VIVE.ry, TX + VIVE.rx, TY + VIVE.ry], {
    d: 1.4,
    r: 0.7,
    c: "rose",
    proba: (x, y) => (dansOvale(x, y, { rx: VIVE.rx - 3, ry: VIVE.ry - 2 }) ? 0.5 : 1),
    t: (x) => (0.3 * (Math.abs(x - TX) - EAU.rx)) / (VIVE.rx - EAU.rx),
  });
  P.texte(TX, 192, "grandes marées", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Les bosses d'eau gonflent et dégonflent le long de l'axe ; le Soleil rayonne.
export const vie: Vie = vies.selon(
  [(p) => p.c === "bleu" || p.c === "rose", (p, _i, t) => [(p.x - TX) * 0.05 * Math.sin(t * 1.2), 0, 1, 1]],
  [(p) => p.x < 50, vies.vague({ axe: "y", v: 70, long: 240, ampl: 0.5, large: 200 })],
);
