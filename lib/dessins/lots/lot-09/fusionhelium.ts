/* 7d4122e9-6a1d-4f7d-b11b-395bcd66311a — Au cœur du Soleil, quel est le bilan de la chaîne proton-proton, la suite de fusions qui produit son énergie ? → Quatre noyaux d'hydrogène fusionnant en un noyau d'hélium. Quatre noyaux d'hydrogène, un proton chacun, convergent des quatre coins ; au centre naît un seul noyau d'hélium 4 (deux protons, deux neutrons), d'où jaillit la lumière. */
import { proche, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "fusionhelium";

const C: [number, number] = [180, 112];
// Les quatre hydrogènes, aux quatre coins.
const H: [number, number][] = [[58, 48], [302, 48], [58, 176], [302, 176]];
// L'hélium 4 : deux protons (sur une diagonale) et deux neutrons (sur l'autre).
const E = 8.6;
const HE: { x: number; y: number; proton: boolean }[] = [
  { x: C[0] - E, y: C[1] - E, proton: true },
  { x: C[0] + E, y: C[1] - E, proton: false },
  { x: C[0] - E, y: C[1] + E, proton: false },
  { x: C[0] + E, y: C[1] + E, proton: true },
];
const angleDe = ([x, y]: [number, number]) => Math.atan2(y - C[1], x - C[0]);

export const dessin: Dessin = (P) => {
  // Un hydrogène par étape : son proton, et son chemin vers le centre.
  H.forEach(([x, y], k) => {
    P.etape("goutte");
    P.bille(x, y, 10, "encre", 0);
    const a = angleDe([x, y]);
    const [ux, uy] = [-Math.cos(a), -Math.sin(a)];
    const [fx, fy] = [C[0] - ux * 50, C[1] - uy * 50];
    P.ligne(x + ux * 18, y + uy * 18, fx, fy, { pas: 4, r: 0.8, c: "gris", t0: 0.05, t1: 0.3 });
    // La pointe de la flèche.
    for (const s of [-1, 1]) P.ligne(fx, fy, fx - 9 * (ux * Math.cos(0.5) - s * uy * Math.sin(0.5)), fy - 9 * (uy * Math.cos(0.5) + s * ux * Math.sin(0.5)), { pas: 2.2, r: 0.8, c: "gris", t0: 0.3, t1: 0.3 });
    P.texte(x + (k % 2 ? 18 : -18), y - 4, "H", { police: "sans", gras: true, taille: 15, c: "encre" });
  });
  // Le carillon : un seul noyau d'hélium, et la lumière qui en jaillit.
  P.etape("carillon");
  HE.forEach(({ x, y, proton }) => P.bille(x, y, 9, proton ? "rose" : "gris", 0));
  const chemins = H.map(angleDe);
  for (let k = 0; k < 24; k++) {
    const a = (2 * Math.PI * k) / 24;
    if (chemins.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.3)) continue;
    const long = k % 2 ? 12 : 20;
    P.ligne(C[0] + 30 * Math.cos(a), C[1] + 30 * Math.sin(a), C[0] + (30 + long) * Math.cos(a), C[1] + (30 + long) * Math.sin(a), { pas: 2.6, r: 0.9, c: "jaune", t0: 0.15, t1: 0.35 });
  }
  P.texte(C[0], 218, "hélium 4", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Les hydrogènes s'avancent vers le centre et reculent ; le noyau d'hélium bat, sa lumière tourne.
export const vie: Vie = vies.selon(
  [(p) => p.c === "jaune", vies.lueur(C[0], C[1], { v: 0.3, ampl: 0.8 })],
  [
    (p) => p.c === "encre",
    (p, _i, t) => {
      const [x, y] = H[proche(p.x, p.y, H)];
      const s = 0.04 * (1 - Math.cos(t * 1.6));
      return [(C[0] - x) * s, (C[1] - y) * s, 1, 1];
    },
  ],
  [(p) => Math.hypot(p.x - C[0], p.y - C[1]) < 22, vies.respire(C[0], C[1], { ampl: 0.06, v: 3.2 })],
);
