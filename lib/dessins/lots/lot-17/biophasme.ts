/* 9b6ae2c1-5a9b-43ce-8876-a62ffa450438 — Comment appelle-t-on, en biologie, l'ensemble des moyens par lesquels un animal se rend indiscernable de son milieu, par sa couleur, ses motifs ou sa forme ? → Le camouflage. Une branche et ses brindilles ; l'une d'elles, du même vert, se trahit à la fin : six pattes, deux antennes et un œil — c'est un phasme. */
import { dansPoly, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "biophasme";

type Pt2 = [number, number];
// Un rameau : un trait épais, plus fin vers son bout.
function rameau(P: Pinceau, a: Pt2, b: Pt2, e0: number, e1: number, t0 = 0) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const L = Math.hypot(dx, dy);
  const [nx, ny] = [-dy / L, dx / L];
  const poly: Pt2[] = [
    [a[0] + nx * e0, a[1] + ny * e0],
    [b[0] + nx * e1, b[1] + ny * e1],
    [b[0] - nx * e1, b[1] - ny * e1],
    [a[0] - nx * e0, a[1] - ny * e0],
  ];
  P.semer((x, y) => dansPoly(x, y, poly), [Math.min(a[0], b[0]) - e0, Math.min(a[1], b[1]) - e0, Math.max(a[0], b[0]) + e0, Math.max(a[1], b[1]) + e0], {
    d: 1.1,
    r: 0.72,
    c: "vert",
    t: (x, y) => t0 + (0.3 * ((x - a[0]) * dx + (y - a[1]) * dy)) / (L * L),
  });
}

// La branche maîtresse, et ses brindilles.
const BRANCHE: [Pt2, Pt2, number, number] = [[14, 206], [346, 150], 5, 3];
const BRINDILLES: [Pt2, Pt2, number, number][] = [
  [[66, 197], [36, 96], 2.6, 1.2],
  [[52, 156], [86, 120], 1.4, 0.8],
  [[246, 167], [302, 64], 2.6, 1.2],
  [[279, 106], [318, 98], 1.3, 0.8],
  [[310, 156], [340, 118], 1.8, 1],
];
// Le phasme : un corps de brindille, de son attache sur la branche jusqu'à sa tête.
const QUEUE: Pt2 = [124, 187], TETE: Pt2 = [204, 72];
const sur = (u: number): Pt2 => [QUEUE[0] + (TETE[0] - QUEUE[0]) * u, QUEUE[1] + (TETE[1] - QUEUE[1]) * u];
// Six pattes : trois de chaque côté, chacune en deux segments (cuisse, puis jambe),
// donnés le long du corps (vers la tête) et en travers (vers l'extérieur).
const PAIRES: [number, Pt2, Pt2][] = [
  [0.8, [9, 15], [20, 5]],
  [0.6, [1, 17], [-5, 13]],
  [0.42, [-7, 15], [-20, 6]],
];

export const dessin: Dessin = (P) => {
  // Le décor : le ciel n'est rien ; un sol de feuilles mortes, très pâle.
  P.ligne(14, 228, 346, 228, { pas: 3.4, r: 0.6, c: "pale" });
  // La branche et ses brindilles.
  P.etape("souffle");
  rameau(P, ...BRANCHE);
  for (const b of BRINDILLES) rameau(P, ...b, 0.1);
  // Une brindille de plus, du même vert…
  P.etape("goutte");
  rameau(P, QUEUE, TETE, 2.4, 2);
  // … qui a des pattes, des antennes et un œil.
  P.etape("carillon");
  const [dx, dy] = [TETE[0] - QUEUE[0], TETE[1] - QUEUE[1]];
  const L = Math.hypot(dx, dy);
  const [ux, uy, nx, ny] = [dx / L, dy / L, -dy / L, dx / L];
  const vers = ([x, y]: Pt2, [a, b]: Pt2, cote: number): Pt2 => [x + ux * a + nx * cote * b, y + uy * a + ny * cote * b];
  PAIRES.forEach(([u, cuisse, jambe], k) =>
    [-1, 1].forEach((cote) => {
      const genou = vers(sur(u), cuisse, cote);
      P.trace([sur(u), genou, vers(genou, jambe, cote)], { pas: 1.3, r: 0.8, c: "vert", t0: 0.05 * k, t1: 0.05 * k + 0.15 });
    }),
  );
  for (const cote of [-1, 1])
    P.trace([TETE, [TETE[0] + ux * 26 + nx * cote * 5, TETE[1] + uy * 26 + ny * cote * 5], [TETE[0] + ux * 46 + nx * cote * 14, TETE[1] + uy * 46 + ny * cote * 14]], {
      pas: 1.6,
      r: 0.55,
      c: "vert",
      t0: 0.2,
      t1: 0.35,
    });
  P.disque(TETE[0] - ux * 2, TETE[1] - uy * 2, 3.4, { d: 0.8, r: 0.75, c: "rose", t0: 0.3, t1: 0.35 });
  P.texte(150, 50, "phasme", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Le phasme se balance comme une brindille au vent, depuis son attache ; le reste ne bouge pas.
export const vie: Vie = (p, _i, t) => {
  if (p.e < 2) return [0, 0, 1, 1];
  const a = 0.035 * Math.sin(t * 1.3) + 0.012 * Math.sin(t * 3.1);
  const [x, y] = [p.x - QUEUE[0], p.y - QUEUE[1]];
  return [x * Math.cos(a) - y * Math.sin(a) - x, x * Math.sin(a) + y * Math.cos(a) - y, 1, 1];
};
