/* 7b033772-d780-4941-9f73-499ff6a537d2 — Parmi les trois principaux types de rayonnement radioactif, lequel correspond à l'émission de photons très énergétiques, sans masse ni charge électrique ? → Le rayonnement gamma. Trois rayons sortent d'une source : alpha (des noyaux d'hélium) et bêta (des électrons) s'arrêtent vite, l'onde gamma traverse tout et ne s'éteint que dans un mur de plomb. */
import { proche, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "gammaplomb";

const YA = 56, YB = 118, YG = 180, X0 = 50;
const MUR = { x0: 264, x1: 306, y0: 28, y1: 210 };
const ALPHAS = [64, 88, 112].map((x) => [x, YA]);
const BETAS = Array.from({ length: 10 }, (_, k) => [64 + k * 14, YB]);
// L'onde gamma : pleine jusqu'au mur, qui l'éteint sur son épaisseur.
const ampl = (x: number) => (x < MUR.x0 ? 9 : 9 * Math.max(0, 1 - (x - MUR.x0) / 32));
const onde = (x: number, t = 0) => YG + ampl(x) * Math.sin((x - X0) / 4.2 - t);

export const dessin: Dessin = (P) => {
  // Le décor : la source.
  P.trace(rect(20, 36, 34, 200), { ferme: true, pas: 1.6, r: 0.7, c: "gris" });
  P.semer(() => true, [21, 37, 33, 199], { d: 2.4, r: 0.6, c: "gris", proba: () => 0.5 });
  // Alpha : des noyaux d'hélium, deux protons et deux neutrons, qui s'arrêtent vite.
  P.etape("goutte");
  P.texte(X0 - 4, YA - 22, "α", { police: "sans", gras: true, taille: 16, c: "encre" });
  ALPHAS.forEach(([x, y], k) =>
    [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(([dx, dy], j) => P.bille(x + dx, y + dy, 3.4, j === 0 || j === 3 ? "encre" : "gris", 0.06 * k)),
  );
  // Bêta : des électrons, qui vont un peu plus loin.
  P.etape("goutte");
  P.texte(X0 - 4, YB - 22, "β", { police: "sans", gras: true, taille: 16, c: "encre" });
  BETAS.forEach(([x, y], k) => P.bille(x, y, 1.8, "encre", 0.025 * k));
  // Le mur de plomb.
  P.etape("souffle");
  P.trace(rect(MUR.x0, MUR.y0, MUR.x1, MUR.y1), { ferme: true, pas: 1.4, r: 0.9, c: "encre" });
  P.semer(() => true, [MUR.x0 + 1, MUR.y0 + 1, MUR.x1 - 1, MUR.y1 - 1], { d: 1.7, r: 0.65, c: "gris", proba: () => 0.55 });
  P.texte((MUR.x0 + MUR.x1) / 2, 226, "plomb", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Gamma : une onde, sans masse ni charge, qui traverse tout jusqu'au plomb.
  P.etape("carillon");
  P.texte(X0 - 4, YG - 22, "γ", { police: "sans", gras: true, taille: 18, c: "rose" });
  for (let x = X0 + 10; x <= MUR.x0 + 32; x += 1.6) P.point(x, onde(x), 1, "rose", (0.35 * (x - X0)) / (MUR.x0 - X0));
};

// L'onde gamma file vers le plomb ; les noyaux alpha et les électrons frémissent sur place, chacun d'un bloc.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") return [0, onde(p.x, t * 4) - onde(p.x), 1, 1];
  if (p.e === 1) {
    const k = proche(p.x, p.y, ALPHAS);
    return [1.2 * Math.sin(t * 2.4 + k * 1.9), 0, 1, 1];
  }
  if (p.e === 2) {
    const k = proche(p.x, p.y, BETAS);
    return [1.5 * Math.sin(t * 4 + k * 1.3), 0.8 * Math.sin(t * 5 + k * 2.1), 1, 1];
  }
  return [0, 0, 1, 1];
};
