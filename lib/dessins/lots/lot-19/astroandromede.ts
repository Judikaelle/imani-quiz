/* 5745ab9b-1e22-4d53-b15b-44a85b5be347 — Quelle est la grande galaxie spirale la plus proche de la nôtre, visible à l'œil nu ? → La galaxie d'Andromède. La Voie lactée, vue de face, puis la distance qui la sépare d'Andromède, une flèche tournée vers nous ; Andromède, inclinée, arrive au carillon. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "astroandromede";

// La Voie lactée, de face ; Andromède, très inclinée et penchée.
const VL = { x: 78, y: 108, R: 56, k: 1, pente: 0 };
const AN = { x: 276, y: 100, R: 66, k: 0.36, pente: -0.55 };
type Galaxie = typeof VL;

/** Les coordonnées à l'écran d'un point (r, a) du disque de la galaxie. */
const place = (g: Galaxie, r: number, a: number): [number, number] => {
  const [u, v] = [r * Math.cos(a), r * g.k * Math.sin(a)];
  return [g.x + u * Math.cos(g.pente) - v * Math.sin(g.pente), g.y + u * Math.sin(g.pente) + v * Math.cos(g.pente)];
};

/** Un bulbe dense, deux bras en spirale, un halo clairsemé. */
function galaxie(P: Pinceau, g: Galaxie, coeur: Couleur, bras: Couleur, ombre: Couleur) {
  for (let j = 0; j < 260; j++) {
    const r = g.R * 0.2 * Math.sqrt(P.rng()), a = P.rng() * 2 * Math.PI;
    const [x, y] = place(g, r, a);
    P.point(x, y, 0.55 + 0.35 * P.rng(), coeur, 0.15 * (r / (g.R * 0.2)));
  }
  for (const phase of [0, Math.PI])
    for (let j = 0; j < 420; j++) {
      const u = j / 420, a = phase + u * 2.9 * Math.PI, e = (P.rng() - 0.5) * (5 + 12 * u);
      const [x, y] = place(g, g.R * (0.16 + 0.84 * u) + e, a + (P.rng() - 0.5) * 0.12);
      P.point(x, y, 0.5 + 0.45 * P.rng(), P.rng() < 0.25 ? ombre : bras, 0.1 + 0.35 * u);
    }
  for (let j = 0; j < 160; j++) {
    const r = g.R * Math.sqrt(P.rng()), a = P.rng() * 2 * Math.PI;
    const [x, y] = place(g, r, a);
    P.point(x, y, 0.4 + 0.2 * P.rng(), ombre, 0.3 + 0.2 * P.rng());
  }
}

export const dessin: Dessin = (P) => {
  // La Voie lactée.
  P.etape("souffle");
  galaxie(P, VL, "jaune", "indigo", "violet");
  // La distance, et le sens du mouvement : Andromède vient vers nous.
  P.etape("goutte");
  P.ligne(146, 112, 214, 112, { pas: 3, r: 0.8, c: "gris", t0: 0.25, t1: 0 });
  P.trace([[154, 105], [146, 112], [154, 119]], { pas: 1.8, r: 0.85, c: "gris" });
  P.texte(180, 212, "2,5 millions d'années-lumière", { police: "sans", gras: true, taille: 13, c: "gris" });
  // Andromède.
  P.etape("carillon");
  galaxie(P, AN, "jaune", "rose", "violet");
  P.texte(276, 172, "Andromède", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Chaque galaxie tourne lentement sur elle-même, dans son propre plan ; la flèche avance vers nous.
const tournerDans = (g: Galaxie, p: { x: number; y: number }, a: number): [number, number] => {
  const [dx, dy] = [p.x - g.x, p.y - g.y];
  const [c, s] = [Math.cos(-g.pente), Math.sin(-g.pente)];
  const [u, v] = [dx * c - dy * s, (dx * s + dy * c) / g.k];
  const [u2, v2] = [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)];
  const [x2, y2] = [u2, v2 * g.k];
  return [x2 * Math.cos(g.pente) - y2 * Math.sin(g.pente) - dx, x2 * Math.sin(g.pente) + y2 * Math.cos(g.pente) - dy];
};
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1) return [...tournerDans(VL, p, -0.06 * t), 1, 1];
  if (p.e === 3) return [...tournerDans(AN, p, -0.06 * t), 1, 1];
  if (p.e === 2) return [-2.5 * (0.5 + 0.5 * Math.sin(t * 1.4)), 0, 1, 1];
  return [0, 0, 1, 1];
};
