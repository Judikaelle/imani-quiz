/* 32a59885-8d60-4e4c-8880-35fdbb5c52ef — Combien de planètes compte le Système solaire depuis la reclassification de Pluton en 2006 ? → 8. Huit planètes en rang depuis le Soleil, quatre petites rocheuses puis quatre géantes ; Pluton, à l'écart, reste pâle. */
import { anneau, sphere, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur } from "@/lib/dessins/planche";
export const nom = "huitplanetes";

const Y = 124;
const SOLEIL: [number, number, number] = [-70, Y, 96];
// x, rayon, clair, sombre : quatre rocheuses, quatre géantes (tailles indicatives, pas à l'échelle).
const PLANETES: ReadonlyArray<readonly [number, number, Couleur, Couleur]> = [
  [46, 3.5, "gris", "encre"],
  [62, 6, "jaune", "orange"],
  [80, 6.5, "bleu", "indigo"],
  [96, 4.5, "orange", "rouge"],
  [138, 25, "orange", "rouge"],
  [205, 20, "jaune", "orange"],
  [258, 13, "bleu", "indigo"],
  [296, 12.5, "bleu", "indigo"],
];
const PLUTON = 334;

export const dessin: Dessin = (P) => {
  // Le décor : le bord du Soleil, à gauche, et Pluton, pâle et à l'écart.
  P.semer((x, y) => Math.hypot(x - SOLEIL[0], y - SOLEIL[1]) < SOLEIL[2], [0, Y - 96, 26, Y + 96], { d: 1.8, r: 0.7, c: () => (P.rng() < 0.3 ? "orange" : "jaune"), proba: (x, y) => 0.35 + 0.65 * Math.exp(-(SOLEIL[2] - Math.hypot(x - SOLEIL[0], y - SOLEIL[1])) / 4) });
  P.disque(PLUTON, Y, 2.6, { d: 0.9, r: 0.55, c: "gris" });
  P.texte(PLUTON, Y + 16, "Pluton", { police: "sans", taille: 10, c: "gris" });
  // Les huit planètes, une par étape ; la huitième sonne.
  PLANETES.forEach(([x, R, clair, sombre], k) => {
    P.etape(k === 7 ? "carillon" : k < 4 ? "tic" : "goutte");
    if (k === 5) anneau(P, x, Y, 34, 7, 3, "orange", { d: 1.1, r: 0.6 });
    sphere(P, x, Y, R, clair, sombre, { d: R > 10 ? 1.6 : 0.9 });
    if (k === 7) P.texte(180, 40, "8", { police: "titre", gras: true, taille: 40, c: "rose" });
  });
};

// Chaque planète glisse un peu sur son orbite, les plus proches du Soleil plus vite ; Pluton s'éloigne et revient.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 0) return p.x > 320 ? [3 * Math.sin(t * 0.5), 0, 1, 1] : [0, 0, 1, 1];
  const k = p.e - 1;
  const a = 0.012 * Math.sin(t * (2.2 - k * 0.22) + k);
  const dx = p.x - SOLEIL[0];
  const dy = p.y - SOLEIL[1];
  return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
};
