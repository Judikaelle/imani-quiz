/* 1cd32395-7e13-42b7-a7f7-b78593d0f77c — Quels sont, dans l'équation générale de la photosynthèse (6 CO2 + 6 H2O + lumière → ...), les deux produits obtenus ? → Le glucose et le dioxygène. Six CO2 et six H2O entrent dans une feuille sous le soleil ; il en sort un glucose et six O2, comptés un à un. */
import { forme, poly, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "photosynthese6";

const RANGS = Array.from({ length: 6 }, (_, k) => 66 + k * 29);
const X_CO2 = 40, X_H2O = 96, X_O2 = 326;
const GLU: [number, number] = [262, 132];
// La feuille : de sa base (152, 188) à sa pointe (212, 72).
const BASE: [number, number] = [152, 188], POINTE: [number, number] = [212, 72];
const AX = POINTE[0] - BASE[0], AY = POINTE[1] - BASE[1], LONG = Math.hypot(AX, AY);
const FEUILLE = (x: number, y: number) => {
  const u = ((x - BASE[0]) * AX + (y - BASE[1]) * AY) / (LONG * LONG);
  if (u <= 0 || u >= 1) return false;
  const v = Math.abs((x - BASE[0]) * AY - (y - BASE[1]) * AX) / LONG;
  return v < 38 * Math.sin(Math.PI * u) ** 0.75 * (1 - 0.25 * u);
};
const PIED: [number, number] = [144, 214];

const co2 = (P: Pinceau, y: number) => {
  P.bille(X_CO2 - 11, y, 5, "rouge", 0);
  P.bille(X_CO2, y, 4.5, "encre", 0.03);
  P.bille(X_CO2 + 11, y, 5, "rouge", 0.06);
};
const h2o = (P: Pinceau, y: number) => {
  P.bille(X_H2O - 8, y - 6, 3.4, "gris", 0);
  P.bille(X_H2O + 8, y - 6, 3.4, "gris", 0);
  P.bille(X_H2O, y, 5.5, "rouge", 0.03);
};
const o2 = (P: Pinceau, y: number) => {
  P.bille(X_O2 - 5.5, y, 5, "rouge", 0);
  P.bille(X_O2 + 5.5, y, 5, "rouge", 0.04);
};
const fleche = (P: Pinceau, x0: number, x1: number, y: number) => {
  P.ligne(x0, y, x1, y, { pas: 3, r: 0.7, c: "gris" });
  P.ligne(x1, y, x1 - 5, y - 4, { pas: 2, r: 0.7, c: "gris" });
  P.ligne(x1, y, x1 - 5, y + 4, { pas: 2, r: 0.7, c: "gris" });
};

export const dessin: Dessin = (P) => {
  // Le décor : ce qui entre, ce qui sort.
  fleche(P, 116, 134, 132);
  fleche(P, 222, 238, 132);
  fleche(P, 284, 304, 132);
  // La feuille, sa tige et sa nervure.
  P.etape("souffle");
  forme(P, FEUILLE, [100, 60, 260, 200], "vert", { d: 1.5, fond: 0.22 });
  P.ligne(BASE[0], BASE[1], POINTE[0] - 0.12 * AX, POINTE[1] - 0.12 * AY, { pas: 2, r: 0.75, c: "vert" });
  P.ligne(PIED[0], PIED[1], BASE[0], BASE[1], { pas: 2, r: 0.9, c: "vert" });
  // La lumière.
  P.etape("goutte");
  P.disque(180, 22, 11, { d: 1.3, r: 0.75, c: "jaune", proba: (x, y) => (Math.hypot(x - 180, y - 22) > 8 ? 1 : 0.5) });
  for (const a of [-0.5, 0, 0.5]) P.ligne(180 + 17 * Math.sin(a), 22 + 17 * Math.cos(a), 180 + 40 * Math.sin(a), 22 + 40 * Math.cos(a), { pas: 3, r: 0.8, c: "jaune" });
  // Six CO2, six H2O.
  RANGS.forEach((y) => { P.etape("tic"); co2(P, y); });
  P.texte(X_CO2, 42, "CO2", { police: "sans", gras: true, taille: 13, c: "encre" });
  RANGS.forEach((y) => { P.etape("tic"); h2o(P, y); });
  // Un glucose…
  P.etape("goutte");
  const hex = poly(6, GLU[0], GLU[1], 16, Math.PI / 6);
  P.trace(hex, { ferme: true, pas: 1.8, r: 0.9, c: "rose" });
  hex.forEach(([x, y]) => P.bille(x, y, 2.6, "rose", 0.1));
  P.texte(GLU[0], GLU[1] + 30, "glucose", { police: "sans", gras: true, taille: 14, c: "rose" });
  // …et six O2.
  RANGS.forEach((y, k) => { P.etape(k === 5 ? "carillon" : "tic"); o2(P, y); });
  P.texte(X_O2, 42, "O2", { police: "sans", gras: true, taille: 14, c: "rose" });
};

// La feuille se balance sur sa tige, le glucose tourne, l'oxygène monte et redescend.
export const vie: Vie = vies.selon(
  [(p) => p.c === "vert", vies.balance(PIED[0], PIED[1], { ampl: 0.035, v: 1.1 })],
  [(p) => p.c === "rose", vies.tourne(GLU[0], GLU[1], { v: 0.25 })],
  [(p) => p.c === "rouge" && p.x > 300, (p, _i, t) => [0, 2.2 * Math.sin(t * 1.6 - (p.y - 66) * 0.03), 1, 1]],
);
