/* b45b1a75-f9ed-415f-ad1c-690b3725295b — Comment appelle-t-on le phénomène par lequel des bactéries échangent du matériel génétique entre elles sans reproduction, participant à la propagation de la résistance aux antibiotiques ? → Le transfert horizontal de gènes. Deux lignées de bactéries d'espèces différentes, bâtonnets et sphères : le gène rose d'une bactérie descend à ses deux filles, puis saute de côté, d'une lignée à l'autre. */
import { distSeg, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "biotransfert";

type Pt2 = [number, number];
const Y = [44, 112, 180];
// Une lignée : une mère, deux filles, quatre petites-filles.
const lignee = (x0: number, e1: number, e2: number): Pt2[][] => [
  [[x0, Y[0]]],
  [[x0 - e1, Y[1]], [x0 + e1, Y[1]]],
  [[x0 - e1 - e2, Y[2]], [x0 - e1 + e2, Y[2]], [x0 + e1 - e2, Y[2]], [x0 + e1 + e2, Y[2]]],
];
const BATONNETS = lignee(92, 38, 18);
const SPHERES = lignee(268, 38, 18);
// Le gène : il naît chez une fille, descend à ses deux filles, puis saute chez la voisine d'en face.
const SOURCE = BATONNETS[1][1];
const FILLES = [BATONNETS[2][2], BATONNETS[2][3]];
const RECOIT = SPHERES[2][0];
const GENES: Pt2[] = [SOURCE, ...FILLES, RECOIT];

function batonnet(P: Pinceau, [x, y]: Pt2) {
  const a: Pt2 = [x, y - 8], b: Pt2 = [x, y + 8], w = 6.5;
  P.semer((px, py) => distSeg(px, py, a, b) <= w, [x - w, y - 8 - w, x + w, y + 8 + w], {
    d: 1.1,
    r: 0.72,
    c: "encre",
    proba: (px, py) => (distSeg(px, py, a, b) > w - 1.8 ? 1 : 0.12),
    t0: 0,
    t1: 0.1,
  });
}
function spherule(P: Pinceau, [x, y]: Pt2) {
  const R = 9.5;
  P.semer((px, py) => (px - x) ** 2 + (py - y) ** 2 <= R * R, [x - R, y - R, x + R, y + R], {
    d: 1.1,
    r: 0.72,
    c: "vert",
    proba: (px, py) => (Math.hypot(px - x, py - y) > R - 1.8 ? 1 : 0.12),
    t0: 0,
    t1: 0.1,
  });
}
/** La descendance : un trait de la mère à chaque fille. */
function filiation(P: Pinceau, gens: Pt2[][]) {
  for (let g = 0; g < 2; g++)
    gens[g + 1].forEach(([fx, fy], k) => {
      const [mx, my] = gens[g][k >> 1];
      P.ligne(mx, my + 15, fx, fy - 15, { pas: 2.6, r: 0.55, c: "gris", t0: 0.1, t1: 0.2 });
    });
}
/** Un petit anneau d'ADN : le gène de résistance. */
function gene(P: Pinceau, [x, y]: Pt2) {
  P.cercle(x, y, 4, { pas: 0.9, r: 0.85, c: "rose" });
}

export const dessin: Dessin = (P) => {
  // Une espèce : des bâtonnets, sur trois générations.
  P.etape("souffle");
  BATONNETS.flat().forEach((pt) => batonnet(P, pt));
  filiation(P, BATONNETS);
  // Une autre espèce, sans parenté : des sphères.
  P.etape("souffle");
  SPHERES.flat().forEach((pt) => spherule(P, pt));
  filiation(P, SPHERES);
  // La résistance apparaît chez une seule bactérie…
  P.etape("goutte");
  gene(P, SOURCE);
  // …et descend à ses deux filles : c'est l'hérédité, verticale.
  P.etape("goutte");
  FILLES.forEach((pt) => gene(P, pt));
  // Elle saute de côté, chez une bactérie d'une autre espèce : le transfert horizontal.
  P.etape("carillon");
  const [x1, x2, y] = [FILLES[1][0] + 10, RECOIT[0] - 14, Y[2]];
  P.ligne(x1, y, x2, y, { pas: 1.6, r: 0.9, c: "rose", t0: 0, t1: 0.2 });
  for (const s of [-1, 1]) P.ligne(x2, y, x2 - 6, y + s * 5, { pas: 1.3, r: 0.9, c: "rose", t0: 0.2, t1: 0.22 });
  gene(P, RECOIT);
  P.texte((x1 + x2) / 2, y + 24, "horizontal", { police: "sans", gras: true, taille: 14, c: "rose" });
};

// Les anneaux de résistance tournent sur eux-mêmes ; un élan court le long de la flèche.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose" && Math.abs(p.y - Y[2]) < 1.5 && p.x > FILLES[1][0] + 5 && p.x < RECOIT[0] - 5, vies.vague({ v: 40, long: 80, large: 30, ampl: 0.8 })],
  ...GENES.map(([gx, gy]): [(p: Parameters<Vie>[0]) => boolean, Vie] => [(p) => p.c === "rose" && Math.hypot(p.x - gx, p.y - gy) < 5, vies.tourne(gx, gy, { v: 1.2 })]),
);
