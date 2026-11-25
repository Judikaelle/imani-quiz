/* f932b9e4-4af2-4ef5-808b-7028009eb5b7 — Chez les abeilles, comment le sexe d'un individu est-il généralement déterminé ? → Les mâles se développent à partir d'œufs non fécondés, les femelles à partir d'œufs fécondés. Deux œufs dans leurs alvéoles : celui qu'un spermatozoïde atteint donne une femelle, celui qui reste seul donne un mâle, sans père. */
import { type Dessin, type Vie, tourne } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "abeillesexe";

// Deux rangs : en haut l'œuf fécondé et sa femelle, en bas l'œuf seul et son mâle.
const XO = 66, XA = 222, XS = 322;
const HAUT = 66, BAS = 170, S = 1.9;
// La racine des ailes, d'où elles battent.
const racine = (x: number, y: number): [number, number] => [x + 5 * S, y - 7 * S];
// Les deux ailes : leur longueur et leur inclinaison vers l'arrière.
const AILES = [[18, 0.85], [13, 0.45]] as const;

/** Une alvéole : un hexagone pâle autour de l'œuf. */
function alveole(P: Pinceau, y: number) {
  const pts = Array.from({ length: 6 }, (_, k): [number, number] => [XO + 30 * Math.cos((k * Math.PI) / 3), y + 30 * Math.sin((k * Math.PI) / 3)]);
  P.trace(pts, { ferme: true, pas: 2.6, r: 0.75, c: "pale" });
}

/** Un œuf, debout dans son alvéole : un bord serré, un dedans clair. */
function oeuf(P: Pinceau, y: number) {
  const q = (px: number, py: number) => ((px - XO) / 8.5) ** 2 + ((py - y) / 15) ** 2;
  P.semer((px, py) => q(px, py) <= 1, [XO - 9, y - 15, XO + 9, y + 15], { d: 1.1, r: 0.7, c: "gris", proba: (px, py) => (q(px, py) > 0.62 ? 1 : 0.15) });
}

/** Une flèche, de l'œuf vers l'abeille. */
function fleche(P: Pinceau, y: number, c: "encre" | "rose") {
  P.ligne(XO + 40, y, XA - 64, y, { pas: 2.6, r: 0.9, c, t0: 0, t1: 0.15 });
  for (const s of [-1, 1]) P.ligne(XA - 64, y, XA - 71, y + s * 5, { pas: 1.6, r: 0.9, c, t0: 0.15, t1: 0.15 });
}

/** Une abeille de profil, tête à droite : abdomen rayé, thorax, tête, antenne, pattes, ailes. */
function abeille(P: Pinceau, x: number, y: number) {
  const ab = (px: number, py: number) => ((px - (x - 12 * S)) / (15 * S)) ** 2 + ((py - y) / (10 * S)) ** 2;
  P.semer((px, py) => ab(px, py) <= 1, [x - 28 * S, y - 10 * S, x + 4 * S, y + 10 * S], {
    d: 1.15,
    r: (px, py) => 0.55 + 0.35 * Math.min(1, ab(px, py)),
    c: (px) => (Math.floor((px - (x - 27 * S)) / (5 * S)) % 2 ? "encre" : "jaune"),
    proba: (px, py) => (ab(px, py) > 0.6 ? 1 : 0.5),
  });
  P.disque(x + 7 * S, y - S, 7 * S, { d: 1.2, r: 0.75, c: () => (P.rng() < 0.3 ? "jaune" : "encre") });
  P.bille(x + 18 * S, y, 5 * S, "encre", 0);
  P.trace([[x + 20 * S, y - 5 * S], [x + 24 * S, y - 12 * S], [x + 28 * S, y - 13 * S]], { pas: 1.4, r: 0.7, c: "encre" });
  for (const k of [-1, 0, 1]) P.trace([[x + (7 + 4 * k) * S, y + 5 * S], [x + (6 + 6 * k) * S, y + 12 * S], [x + (4 + 7 * k) * S, y + 16 * S]], { pas: 1.4, r: 0.7, c: "encre" });
}

/** Les ailes, couchées vers l'arrière et dressées au-dessus du dos. */
function ailes(P: Pinceau, x: number, y: number) {
  const [rx, ry] = racine(x, y);
  for (const [lg, a] of AILES) {
    const L = lg * 0.55 * S, cx = rx - Math.cos(a) * L, cy = ry - Math.sin(a) * L;
    const aile = (px: number, py: number) => {
      const [u, v] = [(px - cx) * Math.cos(a) + (py - cy) * Math.sin(a), -(px - cx) * Math.sin(a) + (py - cy) * Math.cos(a)];
      return (u / L) ** 2 + (v / (4.5 * S)) ** 2;
    };
    P.semer((px, py) => aile(px, py) <= 1, [cx - L - 2, cy - L - 2, cx + L + 2, cy + L + 2], { d: 1.2, r: 0.65, c: "gris", proba: (px, py) => (aile(px, py) > 0.66 ? 1 : 0.1) });
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : deux alvéoles.
  alveole(P, HAUT);
  alveole(P, BAS);
  // Le premier œuf.
  P.etape("goutte");
  oeuf(P, HAUT);
  // Un spermatozoïde l'atteint : l'œuf est fécondé.
  P.etape("goutte");
  P.disque(XO - 11, HAUT - 3, 3, { d: 0.9, r: 0.7, c: "encre" });
  P.trace(Array.from({ length: 14 }, (_, k): [number, number] => [XO - 14 - k * 2.5, HAUT - 4 - k * 1.3 + 2.4 * Math.sin(k * 1.1)]), { pas: 1.3, r: 0.6, c: "encre", t0: 0, t1: 0.2 });
  P.texte(XO, HAUT + 48, "fécondé", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Il donne une femelle.
  P.etape("souffle");
  fleche(P, HAUT, "encre");
  abeille(P, XA, HAUT);
  ailes(P, XA, HAUT);
  P.texte(XS, HAUT + 10, "♀\uFE0E", { police: "sans", gras: true, taille: 30, c: "encre" });
  // Le second œuf reste seul.
  P.etape("goutte");
  oeuf(P, BAS);
  P.texte(XO, BAS + 48, "non fécondé", { police: "sans", gras: true, taille: 14, c: "rose" });
  // Il donne un mâle, sans père.
  P.etape("carillon");
  fleche(P, BAS, "rose");
  abeille(P, XA, BAS);
  ailes(P, XA, BAS);
  P.texte(XS, BAS + 10, "♂\uFE0E", { police: "sans", gras: true, taille: 30, c: "rose" });
};

// Les ailes des deux abeilles battent, chacune autour de sa racine.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "gris" || (p.e !== 3 && p.e !== 5)) return [0, 0, 1, 1];
  const [rx, ry] = racine(XA, p.e === 3 ? HAUT : BAS);
  return [...tourne(p, rx, ry, 0.2 * Math.sin(t * 9 + (p.e === 5 ? 1.3 : 0))), 1, 1];
};
