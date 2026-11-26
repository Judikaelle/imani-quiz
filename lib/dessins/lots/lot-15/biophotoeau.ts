/* dce0c034-704f-4465-9b72-19bbe51fa4fd — Quelle équation-bilan simplifiée résume la façon dont les plantes vertes fabriquent du glucose grâce à la lumière ? → 6 CO2 + 6 H2O + lumière → C6H12O6 + 6 O2. Une feuille au soleil, deux chemins qui la traversent : le CO2 entre par le haut et finit en glucose ; l'eau entre par le bas et en ressort en dioxygène. */
import { forme, poly, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "biophotoeau";

// La feuille, couchée, de sa base (108, 125) à sa pointe (252, 125).
const FX0 = 108, FX1 = 252, FY = 125, FL = 50;
const FEUILLE = (x: number, y: number) => {
  const u = (x - FX0) / (FX1 - FX0);
  return u > 0 && u < 1 && Math.abs(y - FY) < FL * Math.sin(Math.PI * u) ** 0.8 * (1 - 0.2 * u);
};
// Les deux chemins : le CO2 en haut, l'eau en bas.
const YH = 100, YB = 152;
const GLU: [number, number] = [308, YH];
const O2: [number, number][] = [[302, 160], [326, 146], [316, 178]];

const fleche = (P: Pinceau, x0: number, x1: number, y: number, c: Couleur, t0: number, t1: number) => {
  P.ligne(x0, y, x1, y, { pas: 3, r: 0.85, c, t0, t1 });
  P.ligne(x1, y, x1 - 6, y - 4.5, { pas: 1.8, r: 0.85, c, t0: t1, t1 });
  P.ligne(x1, y, x1 - 6, y + 4.5, { pas: 1.8, r: 0.85, c, t0: t1, t1 });
};

export const dessin: Dessin = (P) => {
  // Le décor : la tige.
  P.trace([[FX0, FY], [94, 150], [86, 200], [84, 226]], { pas: 2.6, r: 0.7, c: "pale" });
  // La feuille.
  P.etape("souffle");
  forme(P, FEUILLE, [FX0, FY - FL, FX1, FY + FL], "vert", { d: 1.6, fond: 0.12 });
  P.ligne(FX0, FY, FX1 - 10, FY, { pas: 2, r: 0.8, c: "vert" });
  for (const x of [140, 172, 204]) for (const s of [-1, 1]) P.ligne(x, FY, x + 18, FY + s * 26, { pas: 2.2, r: 0.65, c: "vert" });
  // La lumière.
  P.etape("goutte");
  P.disque(40, 34, 12, { d: 1.2, r: 0.75, c: "jaune", proba: (x, y) => (Math.hypot(x - 40, y - 34) > 9 ? 1 : 0.5) });
  for (const a of [0.35, 0.75, 1.15]) P.ligne(40 + 18 * Math.cos(a), 34 + 18 * Math.sin(a), 40 + 40 * Math.cos(a), 34 + 40 * Math.sin(a), { pas: 3, r: 0.8, c: "jaune" });
  // Le CO2 entre…
  P.etape("goutte");
  P.bille(30, YH, 5, "gris", 0);
  P.bille(42, YH, 4.5, "encre", 0.03);
  P.bille(54, YH, 5, "gris", 0.06);
  P.texte(42, YH - 18, "CO₂", { police: "sans", gras: true, taille: 14, c: "gris" });
  // …et finit en glucose.
  P.etape("goutte");
  fleche(P, 66, 288, YH, "gris", 0, 0.25);
  const hex = poly(6, GLU[0], GLU[1], 13, Math.PI / 6);
  P.trace(hex, { ferme: true, pas: 1.7, r: 0.9, c: "encre", t0: 0.25, t1: 0.35 });
  hex.forEach(([x, y]) => P.bille(x, y, 2.4, "encre", 0.35));
  // L'eau entre par le bas…
  P.etape("goutte");
  P.semer((x, y) => (y >= YB ? Math.hypot(x - 42, y - YB) < 9 : Math.abs(x - 42) < 9 * ((y - (YB - 17)) / 17) ** 1.2), [32, YB - 17, 52, YB + 9], { d: 1.1, r: 0.7, c: "bleu" });
  P.ligne(58, YB, 180, YB, { pas: 3, r: 0.85, c: "bleu", t0: 0.1, t1: 0.3 });
  // …et ressort en dioxygène.
  P.etape("carillon");
  fleche(P, 183, 288, YB, "rose", 0, 0.2);
  O2.forEach(([x, y], k) => {
    P.bille(x - 4.6, y, 4.4, "rose", 0.2 + 0.05 * k);
    P.bille(x + 4.6, y, 4.4, "rose", 0.22 + 0.05 * k);
  });
  P.texte(318, 206, "O₂", { police: "titre", taille: 30, c: "rose" });
};

// La feuille se balance sur sa tige ; ce qui entre file le long des chemins ; le dioxygène monte et redescend.
export const vie: Vie = vies.selon(
  [(p) => p.c === "vert", vies.balance(FX0, FY, { ampl: 0.03, v: 1.1 })],
  [(p) => p.c === "rose" && p.x > 292, (_p, _i, t) => [0, 2.4 * Math.sin(t * 1.5), 1, 1]],
  [(p) => (p.c === "gris" || p.c === "bleu" || p.c === "rose") && p.x > 60 && p.x < 290 && (Math.abs(p.y - YH) < 6 || Math.abs(p.y - YB) < 6), vies.vague({ v: 70, ampl: 0.9, large: 120 })],
);
