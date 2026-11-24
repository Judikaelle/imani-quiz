/* 62289ec8-6b1c-4740-8f11-3441f06b3785 — Quel est le nom de la suite de nombres où chaque terme est la somme des deux précédents (0, 1, 1, 2, 3, 5, 8...) ? → La suite de Fibonacci. Des colonnes de 1, 1, 2, 3, 5, 8 et 13 points : chacune est la précédente (en bleu) surmontée de celle d'avant (en rose). */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "fibocolonnes";

const SUITE = [1, 1, 2, 3, 5, 8, 13];
const BAS = 190, PAS = 11.2, X0 = 46, ECART = 44.5;
const cx = (k: number) => X0 + k * ECART;

export const dessin: Dessin = (P) => {
  P.ligne(20, BAS + 10, 340, BAS + 10, { pas: 3.4, r: 0.55, c: "pale" });
  SUITE.forEach((n, k) => {
    P.etape(k === SUITE.length - 1 ? "carillon" : "goutte");
    // Le bas reprend la colonne d'avant, le haut celle d'avant encore.
    const avant = k >= 2 ? SUITE[k - 1] : n;
    for (let j = 0; j < n; j++) P.disque(cx(k), BAS - j * PAS, 4.4, { d: 1.15, r: 0.75, c: j < avant ? "bleu" : "rose", t: () => j * 0.012 + P.rng() * 0.03 });
    P.texte(cx(k), BAS + 28, String(n), { police: "titre", taille: 18, c: k === SUITE.length - 1 ? "rose" : "encre" });
  });
  P.texte(cx(0) - 8, 58, "Fibonacci", { police: "sans", gras: true, taille: 22, c: "rose", aligne: "left" });
};

// Les colonnes s'allument l'une après l'autre, comme la suite qui avance.
const CENTRES = SUITE.map((n, k) => [cx(k), BAS - ((n - 1) * PAS) / 2]);
export const vie: Vie = (p, i, t) => {
  if (p.y > BAS + 6) return [0, 0, 1, 1];
  const k = Math.round((p.x - X0) / ECART);
  return vies.tour(CENTRES, { v: 1.4, ampl: 1.3 })({ ...p, x: CENTRES[k][0], y: CENTRES[k][1] }, i, t);
};
