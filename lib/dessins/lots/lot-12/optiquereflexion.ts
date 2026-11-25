/* 62a41f58-65e9-49b7-ba36-4b54a71efc1a — Qu'est-ce que la réflexion totale interne, phénomène à la base des fibres optiques ? → Au-delà d'un angle critique, un rayon lumineux est entièrement réfléchi. Trois rayons partent d'une lampe dans le verre vers l'air, de plus en plus inclinés : le premier sort en se brisant, le deuxième, à l'angle critique, rase la surface, le troisième revient tout entier dans le verre. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur } from "@/lib/dessins/planche";
export const nom = "optiquereflexion";

// La surface entre le verre (dessous, indice 1,5) et l'air (dessus), et la lampe dans le verre.
const SURF = 110;
const S: [number, number] = [52, 198];
const N_VERRE = 1.5;
const deg = (a: number) => (a * Math.PI) / 180;
const CRITIQUE = Math.asin(1 / N_VERRE);
const H = S[1] - SURF;
const impact = (i: number): [number, number] => [S[0] + H * Math.tan(i), SURF];

// Les trois incidences : sous, à, et au-delà de l'angle critique (41,8° pour le verre).
const I1 = deg(20), I3 = deg(62);
const A1 = impact(I1), A2 = impact(CRITIQUE), A3 = impact(I3);
// Le premier sort, réfracté : il s'écarte de la verticale.
const R1 = Math.asin(N_VERRE * Math.sin(I1));
const B1: [number, number] = [A1[0] + 86 * Math.sin(R1), SURF - 86 * Math.cos(R1)];
// Le deuxième rase la surface ; le troisième redescend, au même angle.
const B2: [number, number] = [A2[0] + 62, SURF];
const B3: [number, number] = [332, SURF + (332 - A3[0]) / Math.tan(I3)];

const RAYONS: { a: [number, number]; b: [number, number]; c: Couleur }[] = [
  { a: A1, b: B1, c: "orange" },
  { a: A2, b: B2, c: "gris" },
  { a: A3, b: B3, c: "rose" },
];

export const dessin: Dessin = (P) => {
  // Le décor : le verre, serré sous sa surface et qui s'éclaircit vers le fond.
  P.ligne(20, SURF, 340, SURF, { pas: 2.6, r: 0.75, c: "bleu" });
  P.semer((_x, y) => y > SURF + 2, [20, SURF, 340, 226], { d: 3, r: 0.6, c: "bleu", proba: (_x, y) => 0.02 + 0.85 * Math.exp(-(y - SURF) / 10) });
  // La lampe, dans le verre.
  P.etape("goutte");
  P.bille(S[0], S[1], 6.5, "jaune", 0);
  P.cercle(S[0], S[1], 6.5, { pas: 1.4, r: 0.7, c: "orange" });
  P.texte(302, 52, "air", { police: "sans", gras: true, taille: 16, c: "gris" });
  P.texte(300, 210, "verre", { police: "sans", gras: true, taille: 16, c: "bleu" });
  // Trois rayons, de plus en plus inclinés.
  RAYONS.forEach(({ a, b, c }, k) => {
    P.etape(k === 2 ? "carillon" : "goutte");
    // Le rayon qui rase la surface se tient juste au-dessus, pour ne pas s'y confondre.
    const dy = k === 1 ? -2.2 : 0;
    P.ligne(S[0] + 2, S[1] - 6, a[0], a[1] + dy, { pas: 2.4, r: 1.1, c, t0: 0, t1: 0.2 });
    P.ligne(a[0], a[1] + dy, b[0], b[1] + dy, { pas: 2.4, r: 1.1, c, t0: 0.2, t1: 0.35 });
  });
};

// Un éclat de lumière court sur chaque rayon, de la lampe jusqu'au bout ; la lampe brille.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1) return [0, 0, 1 + 0.15 * Math.sin(t * 3), 1];
  if (p.e < 2) return [0, 0, 1, 1];
  const { a } = RAYONS[p.e - 2];
  const L = Math.hypot(a[0] - S[0], a[1] - S[1]);
  const s = p.y > SURF + 0.5 && p.x <= a[0] + 0.5 ? Math.hypot(p.x - S[0], p.y - S[1]) : L + Math.hypot(p.x - a[0], p.y - a[1]);
  const front = ((t * 110 + (p.e - 2) * 60) % 340) - 20;
  return [0, 0, 1 + 0.9 * Math.exp(-((s - front) ** 2) / 120), 1];
};
