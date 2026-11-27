/* cf1af805-9431-4d60-b93f-0a2551638e4c — Quelle civilisation a construit les pyramides de Gizeh ? → Les Égyptiens. Les trois pyramides de Gizeh, à l'échelle de leurs bases et de leurs hauteurs : Mykérinos, Khéphren, puis Khéops, la plus grande, au carillon. */
import { aplat, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "histokheops";

const SOL = 186;
// Les bases (230, 215, 103 m) et les hauteurs d'origine (146, 143,5, 65 m), à 0,55 px le mètre.
const K = 0.55;
const PYRAMIDES: [number, number, number][] = [
  [46, 103 * K, 65 * K], // Mykérinos
  [144, 215 * K, 143.5 * K], // Khéphren
  [270, 230 * K, 146 * K], // Khéops
];

/** Une pyramide de trois quarts : la face au soleil, claire, et la face à l'ombre, serrée. */
function pyramide(P: Pinceau, x: number, base: number, h: number) {
  const [g, d, s, a] = [x - base / 2, x + base / 2, x + base * 0.12, x - base * 0.04];
  aplat(P, [[g, SOL], [a, SOL - h], [s, SOL]], "jaune", { fond: 0.12, bord: 3, d: 1.7, r: 0.65 });
  aplat(P, [[s, SOL], [a, SOL - h], [d, SOL]], "orange", { fond: 0.5, bord: 4, d: 1.5, r: 0.8 });
  P.trace([[g, SOL], [a, SOL - h], [d, SOL]], { pas: 1.8, r: 0.7, c: "orange", t0: 0, t1: 0.25 });
  P.ligne(a, SOL - h, s, SOL, { pas: 2, r: 0.7, c: "orange", t0: 0.05, t1: 0.25 });
}

export const dessin: Dessin = (P) => {
  // Le décor : le sable.
  P.ligne(14, SOL + 1, 346, SOL + 1, { pas: 3.2, r: 0.6, c: "pale" });
  PYRAMIDES.forEach(([x, base, h], k) => {
    P.etape(k === 2 ? "carillon" : "souffle");
    pyramide(P, x, base, h);
    if (k === 2) P.texte(x, SOL + 24, "Khéops", { police: "sans", gras: true, taille: 17, c: "rose" });
  });
};

// Le soleil glisse sur les faces, d'une pyramide à l'autre.
export const vie: Vie = vies.vague({ filtre: (p) => p.e > 0, v: 60, ampl: 0.55, large: 260 });
