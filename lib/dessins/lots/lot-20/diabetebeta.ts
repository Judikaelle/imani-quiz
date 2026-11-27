/* 3ce95523-cdac-4c5d-a4d0-ed210127fac0 — Quelle maladie auto-immune se caractérise par une attaque du système immunitaire contre les cellules bêta du pancréas ? → Le diabète de type 1. Un îlot du pancréas : ses cellules bêta, en bleu, sont rayées l'une après l'autre par une cellule immunitaire rouge, et seules les autres cellules de l'îlot restent. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "diabetebeta";

const CX = 180, CY = 122, RX = 142, RY = 88;
const BETA: [number, number][] = [[112, 96], [180, 80], [248, 96], [120, 152], [190, 162], [258, 148]];
const AUTRES: [number, number][] = [[64, 124], [150, 122], [218, 126], [298, 116], [150, 62], [222, 182], [76, 160], [292, 160]];
const RB = 15;
// La cellule immunitaire arrive par le haut à gauche de sa cible.
const ATTAQUE = BETA.map(([x, y]): [number, number] => [x - 17, y - 15]);

function cellule(P: Pinceau, x: number, y: number) {
  P.semer((px, py) => Math.hypot(px - x, py - y) <= RB, [x - RB, y - RB, x + RB, y + RB], {
    d: 1.5,
    r: 0.75,
    c: "bleu",
    proba: (px, py) => (RB - Math.hypot(px - x, py - y) < 2.2 ? 1 : 0.22),
    t: () => 0.15 * P.rng(),
  });
  P.disque(x + 2, y + 1, 4.5, { d: 1.1, r: 0.75, c: "indigo", t0: 0.1, t1: 0.15 });
}

export const dessin: Dessin = (P) => {
  // Le décor : l'îlot et ses autres cellules, pâles.
  P.trace(Array.from({ length: 60 }, (_, k): [number, number] => [CX + RX * Math.cos((k * Math.PI) / 30), CY + RY * Math.sin((k * Math.PI) / 30)]), { ferme: true, pas: 3, r: 0.7, c: "pale" });
  for (const [x, y] of AUTRES) P.cercle(x, y, 10, { pas: 2.6, r: 0.7, c: "pale" });
  // Les cellules bêta, qui font l'insuline.
  P.etape("souffle");
  BETA.forEach(([x, y]) => cellule(P, x, y));
  P.texte(CX, 16, "cellules bêta", { police: "sans", gras: true, taille: 15, c: "bleu" });
  // Le système immunitaire les détruit, l'une après l'autre.
  BETA.forEach(([x, y], k) => {
    P.etape(k === BETA.length - 1 ? "carillon" : "faux");
    const [ax, ay] = ATTAQUE[k];
    P.bille(ax, ay, 7, "rouge", 0);
    for (const s of [-1, 1]) P.ligne(x - 9, y - 9 * s, x + 9, y + 9 * s, { pas: 1.6, r: 1.05, c: "encre", t0: 0.08, t1: 0.2 });
    if (k === BETA.length - 1) P.texte(CX, 226, "type 1", { police: "titre", taille: 24, c: "rose" });
  });
};

// Chaque cellule immunitaire s'acharne sur la sienne, en avant, en arrière.
export const vie: Vie = (p, _i, t) => {
  if (p.e < 2 || p.c !== "rouge") return [0, 0, 1, 1];
  const k = p.e - 2;
  const a = 1.6 * Math.max(0, Math.sin(t * 3.2 + k * 1.1));
  return [a * 0.75, a * 0.66, 1, 1];
};
