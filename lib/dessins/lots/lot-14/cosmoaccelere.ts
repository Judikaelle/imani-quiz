/* 42cf224b-20a4-4213-9b8d-01521506ed2f — En 2011, Saul Perlmutter, Brian Schmidt et Adam Riess reçoivent le prix Nobel de physique pour avoir découvert, en 1998, quel phénomène cosmologique inattendu ? → L'expansion accélérée de l'Univers. Deux galaxies à quatre instants également espacés : l'écart grandit, et chaque saut est plus long que le précédent — le dernier, en rose. */
import { proche, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "cosmoaccelere";

// Quatre instants, un par rangée, également espacés dans le temps.
const XG = 70;
const RANGS = [42, 94, 146, 198];
// La galaxie lointaine : chaque saut plus long que le précédent (38, 58, 98).
const XD = [112, 150, 208, 306];
const CENTRES: [number, number][] = RANGS.flatMap((y, k): [number, number][] => [[XG, y], [XD[k], y]]);

// Une galaxie : un cœur et deux bras en spirale, vue un peu de biais.
const galaxie = (P: Pinceau, x: number, y: number) => {
  P.bille(x, y, 3.8, "violet", 0);
  for (const b of [0, Math.PI])
    for (let j = 0; j <= 26; j++) {
      const u = j / 26, a = b + u * 2.8 * Math.PI, r = 4 + u * 14;
      P.point(x + r * Math.cos(a), y + 0.62 * r * Math.sin(a), 1.15 - 0.6 * u, "indigo", 0.15 * u);
    }
};

export const dessin: Dessin = (P) => {
  // Le décor : la flèche du temps, qui descend.
  P.ligne(26, 30, 26, 206, { pas: 3.4, r: 0.65, c: "pale" });
  for (const s of [-1, 1]) P.ligne(26, 210, 26 + 5 * s, 202, { pas: 2.4, r: 0.65, c: "pale" });
  P.texte(26, 226, "temps", { police: "sans", gras: true, taille: 12, c: "gris" });
  RANGS.forEach((y, k) => {
    P.etape(k === 3 ? "carillon" : k === 0 ? "souffle" : "goutte");
    galaxie(P, XG, y);
    galaxie(P, XD[k], y);
    // L'écart entre les deux, en pointillé fin.
    P.ligne(XG + 21, y, XD[k] - 21, y, { pas: 4, r: 0.55, c: "gris", t0: 0.1, t1: 0.25 });
    if (k > 0) {
      // Le saut depuis l'instant d'avant : là où était la galaxie, puis la longueur gagnée.
      const c = k === 3 ? "rose" : "gris";
      P.cercle(XD[k - 1], y, 5, { pas: 2.2, r: 0.55, c: "pale" });
      const yb = y + 21;
      P.trace([[XD[k - 1], yb - 5], [XD[k - 1], yb], [XD[k], yb], [XD[k], yb - 5]], { pas: 1.8, r: k === 3 ? 1 : 0.8, c, t0: 0.1, t1: 0.35 });
    }
  });
};

// Chaque galaxie tourne sur elle-même ; le dernier saut, le plus long, pulse.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "indigo" || p.c === "violet") {
    const [cx, cy] = CENTRES[proche(p.x, p.y, CENTRES)];
    const [dx, dy] = tourne({ x: p.x, y: (p.y - cy) / 0.62 + cy }, cx, cy, t * 0.5);
    return [dx, dy * 0.62, 1, 1];
  }
  if (p.c === "rose") return [0, 0, 1 + 0.35 * Math.max(0, Math.sin(t * 2.4)), 1];
  return [0, 0, 1, 1];
};
