/* 0f40a3ec-bdd4-43e9-9d51-1762e806bce9 — Quel processus permet à une cellule de se diviser en deux cellules filles identiques ? → La mitose. Une cellule à quatre chromosomes se divise : chacun des quatre se retrouve à l'identique dans les deux cellules filles. */
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mitosecopie";
const MERE: [number, number, number] = [80, 120, 50];
const FILLES: [number, number, number][] = [[268, 64, 42], [268, 176, 42]];
// Les quatre chromosomes : deux longs, deux courts ; une paire violette et orange de chaque taille.
const CHROMOSOMES: [number, number, number, number, Couleur][] = [
  [-17, -6, 1.25, 28, "violet"],
  [-3, 8, 1.75, 28, "orange"],
  [16, -15, 0.5, 15, "violet"],
  [17, 15, -0.7, 15, "orange"],
];
function membrane(P: Pinceau, [cx, cy, R]: [number, number, number]) {
  P.cercle(cx, cy, R, { pas: 1.5, r: 0.85, c: "encre", t0: 0, t1: 0.2 });
  P.disque(cx, cy, R - 4, { d: 5.5, r: 0.5, c: "pale", proba: () => 0.6 });
}
function chromosome(P: Pinceau, [cx, cy, R]: [number, number, number], k: number) {
  const [dx, dy, a, L, c] = CHROMOSOMES[k];
  const s = R / 50, x = cx + dx * s, y = cy + dy * s, l = (L * s) / 2;
  P.ligne(x - l * Math.cos(a), y - l * Math.sin(a), x + l * Math.cos(a), y + l * Math.sin(a), { pas: 1.3, r: 2.3 * Math.max(0.85, s), c, t0: 0, t1: 0.1 });
}
export const dessin: Dessin = (P) => {
  // La cellule mère et ses quatre chromosomes.
  P.etape("souffle");
  membrane(P, MERE);
  for (let k = 0; k < 4; k++) chromosome(P, MERE, k);
  // Elle se divise…
  P.etape("goutte");
  P.ligne(140, 120, 178, 120, { pas: 2.4, r: 1, c: "gris" });
  P.trace([[178, 120], [200, 104], [218, 90]], { pas: 2.4, r: 1, c: "gris" });
  P.trace([[178, 120], [200, 136], [218, 150]], { pas: 2.4, r: 1, c: "gris" });
  for (const [x, y, ux, uy] of [[218, 90, 18, -14], [218, 150, 18, 14]]) {
    const n = Math.hypot(ux, uy), a = ux / n, b = uy / n;
    for (const s of [-1, 1]) P.ligne(x, y, x - 8 * a + s * 5 * b, y - 8 * b - s * 5 * a, { pas: 2, r: 0.9, c: "gris" });
  }
  P.etape("souffle");
  FILLES.forEach((f) => membrane(P, f));
  // …et chaque chromosome se retrouve dans les deux filles, à l'identique.
  for (let k = 0; k < 4; k++) {
    P.etape(k === 3 ? "carillon" : "goutte");
    FILLES.forEach((f) => chromosome(P, f, k));
  }
  P.texte(170, 92, "mitose", { police: "sans", gras: true, taille: 16, c: "rose" });
};
// Les deux cellules filles s'écartent un peu, puis se rapprochent : la division qui s'achève.
export const vie: Vie = (p, _i, t) => {
  if (p.x < 225) return [0, 0, 1, 1];
  const d = 2.2 * (0.5 + 0.5 * Math.sin(t * 1.3));
  return [0.6 * d, p.y < 120 ? -d : d, 1, 1];
};
