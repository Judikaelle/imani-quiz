/* 0af2c097-5e33-4f88-9bb3-f279493d8c56 — Quel élément chimique représente à lui seul environ 74 % de la masse de la matière ordinaire (baryonique) de l'univers ? → L'hydrogène. Cent billes pour la matière ordinaire : 74 d'hydrogène, 24 d'hélium, 2 pour tout le reste. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "hydrogene74";

const E = 19.4, X0 = 30, Y0 = 30;
const CASE = (j: number): [number, number] => [X0 + (j % 10) * E, Y0 + Math.floor(j / 10) * E];
const H = 74, HE = 24;

export const dessin: Dessin = (P) => {
  P.trace([[X0 - 12, Y0 - 12], [X0 + 9 * E + 12, Y0 - 12], [X0 + 9 * E + 12, Y0 + 9 * E + 12], [X0 - 12, Y0 + 9 * E + 12]], { ferme: true, pas: 3.4, r: 0.55, c: "pale" });
  // Les autres éléments : deux sur cent.
  P.etape("goutte");
  for (let j = H + HE; j < 100; j++) P.disque(...CASE(j), 6.2, { d: 1.3, r: 0.7, c: "gris", t: () => P.rng() * 0.05 });
  // L'hélium : vingt-quatre.
  P.etape("souffle");
  for (let j = H; j < H + HE; j++) P.disque(...CASE(j), 6.2, { d: 1.3, r: 0.7, c: "bleu", t: () => (j - H) * 0.012 + P.rng() * 0.04 });
  P.texte(X0 + 9 * E + 26, 201, "He 24 %", { police: "sans", gras: true, taille: 17, c: "bleu", aligne: "left" });
  // L'hydrogène : soixante-quatorze.
  P.etape("carillon");
  for (let j = 0; j < H; j++) P.disque(...CASE(j), 6.2, { d: 1.3, r: 0.75, c: "rose", t: () => j * 0.008 + P.rng() * 0.04 });
  P.texte(X0 + 9 * E + 26, 104, "H 74 %", { police: "sans", gras: true, taille: 27, c: "rose", aligne: "left" });
};

// Chaque atome s'agite sur place, tout d'un bloc.
const CENTRES = Array.from({ length: 100 }, (_, j) => CASE(j));
export const vie: Vie = (p, _i, t) => {
  if (p.c === "pale") return [0, 0, 1, 1];
  const j = Math.round((p.x - X0) / E) + 10 * Math.round((p.y - Y0) / E);
  if (j < 0 || j > 99 || Math.hypot(p.x - CENTRES[j][0], p.y - CENTRES[j][1]) > 8) return [0, 0, 1, 1];
  return [1.1 * Math.sin(t * 2.3 + j * 1.7), 1.1 * Math.cos(t * 1.9 + j * 2.9), 1, 1];
};
