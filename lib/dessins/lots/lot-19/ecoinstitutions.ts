/* b3403d71-4324-4f9c-91e2-6cb8eb265022 — Le prix Nobel d'économie 2024, attribué à Daron Acemoglu, Simon Johnson et James Robinson, récompensait leurs travaux sur quel thème ? → Les institutions et la prospérité des nations. Les mêmes maisons de part et d'autre d'une frontière : côté institutions extractives, presque tout reste éteint ; côté institutions inclusives, toutes les fenêtres s'allument au carillon. */
import { rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "ecoinstitutions";

const SOL = 178, FRONTIERE = 180;
const MAISONS = [44, 96, 148, 212, 264, 316];
const L = 40, H = 46, TOIT = 20;
// Quatre fenêtres par maison, deux rangs de deux.
const FENETRES = (x: number): [number, number][] => [[x - 9, SOL - 34], [x + 9, SOL - 34], [x - 9, SOL - 16], [x + 9, SOL - 16]];
// Du côté extractif, deux fenêtres allumées sur douze.
const ALLUMEES_A_DROITE = new Set(["4-1", "5-2"]);

function maison(P: Pinceau, x: number) {
  P.trace([[x - L / 2, SOL], [x - L / 2, SOL - H], [x, SOL - H - TOIT], [x + L / 2, SOL - H], [x + L / 2, SOL]], { pas: 1.8, r: 0.8, c: "encre", t0: 0, t1: 0.3 });
  P.ligne(x - L / 2 - 3, SOL - H + 2, x, SOL - H - TOIT - 1, { pas: 2.2, r: 0.7, c: "encre", t0: 0.1, t1: 0.3 });
  P.ligne(x, SOL - H - TOIT - 1, x + L / 2 + 3, SOL - H + 2, { pas: 2.2, r: 0.7, c: "encre", t0: 0.1, t1: 0.3 });
}
function fenetre(P: Pinceau, x: number, y: number, allumee: boolean, c: Couleur) {
  if (allumee) {
    P.semer(() => true, [x - 5, y - 5, x + 5, y + 5], { d: 1.1, r: 0.75, c, t0: 0, t1: 0.2 });
    P.disque(x, y, 10, { d: 2.6, r: 0.45, c: "jaune", proba: (px, py) => (Math.abs(px - x) > 6 || Math.abs(py - y) > 6 ? 0.6 : 0), t0: 0.1, t1: 0.3 });
  } else P.trace(rect(x - 5, y - 5, x + 5, y + 5), { ferme: true, pas: 1.8, r: 0.55, c: "gris", t0: 0, t1: 0.2 });
}

export const dessin: Dessin = (P) => {
  // Le décor : le sol, et la frontière qui le coupe.
  P.ligne(16, SOL + 1, 344, SOL + 1, { pas: 3.2, r: 0.6, c: "pale" });
  P.ligne(FRONTIERE, 30, FRONTIERE, SOL + 14, { pas: 5, r: 0.9, c: "gris" });
  // Les mêmes maisons, des deux côtés.
  P.etape("souffle");
  MAISONS.forEach((x) => maison(P, x));
  // Côté extractif : presque tout reste éteint.
  P.etape("goutte");
  MAISONS.slice(3).forEach((x, m) => FENETRES(x).forEach(([fx, fy], f) => fenetre(P, fx, fy, ALLUMEES_A_DROITE.has(`${m + 3}-${f}`), "orange")));
  P.texte(264, 212, "extractives", { police: "sans", gras: true, taille: 15, c: "gris" });
  // Côté inclusif : toutes les fenêtres s'allument.
  P.etape("carillon");
  MAISONS.slice(0, 3).forEach((x) => FENETRES(x).forEach(([fx, fy]) => fenetre(P, fx, fy, true, "orange")));
  P.texte(96, 212, "inclusives", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Les fenêtres allumées vacillent, chacune à son rythme.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "orange" && !(p.c === "jaune" && p.e > 1)) return [0, 0, 1, 1];
  const k = Math.round(p.x / 18) * 7 + Math.round(p.y / 18) * 3;
  return [0, 0, 1 + 0.18 * Math.sin(t * (1.3 + (k % 5) * 0.2) + k), 1];
};
