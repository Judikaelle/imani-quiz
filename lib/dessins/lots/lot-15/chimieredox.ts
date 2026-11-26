/* 56b78cab-395f-432a-9d99-6d120a0cf810 — Comment appelle-t-on une réaction chimique impliquant un transfert d'électrons entre deux espèces chimiques ? → Une réaction d'oxydoréduction. Deux atomes côte à côte : un électron quitte l'orbite de gauche (oxydation) et rejoint, en rose, celle de droite (réduction). */
import { dist, sphere, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "chimieredox";

const R = 54;
const G: [number, number] = [90, 104];
const D: [number, number] = [270, 104];
const sur = ([cx, cy]: [number, number], a: number): [number, number] => [cx + R * Math.cos(a), cy + R * Math.sin(a)];
// L'électron part du haut-droit de gauche et arrive au haut-gauche de droite.
const DEPART = sur(G, -Math.PI / 4);
const ARRIVEE = sur(D, (-3 * Math.PI) / 4);

/** Un atome : son noyau, son orbite, et ses électrons restants. */
function atome(P: Pinceau, c: [number, number], angles: number[]) {
  sphere(P, c[0], c[1], 21, "gris", "encre", { d: 1.25 });
  P.cercle(c[0], c[1], R, { pas: 2.6, r: 0.65, c: "gris" });
  angles.forEach((a) => {
    const [x, y] = sur(c, a);
    P.bille(x, y, 5, "encre", 0.1);
  });
}

// L'arc que suit l'électron : une parabole au-dessus des deux atomes.
const CTRL: [number, number] = [180, 0];
const arc = (u: number): [number, number] => [
  (1 - u) ** 2 * DEPART[0] + 2 * u * (1 - u) * CTRL[0] + u * u * ARRIVEE[0],
  (1 - u) ** 2 * DEPART[1] + 2 * u * (1 - u) * CTRL[1] + u * u * ARRIVEE[1],
];

export const dessin: Dessin = (P) => {
  // L'atome de gauche, à qui il manque déjà un électron : sa place reste marquée.
  P.etape("souffle");
  atome(P, G, [(-3 * Math.PI) / 4, (3 * Math.PI) / 4, Math.PI / 4]);
  P.cercle(DEPART[0], DEPART[1], 5, { pas: 1.3, r: 0.5, c: "rose" });
  P.texte(G[0], 192, "oxydation", { police: "sans", gras: true, taille: 15, c: "encre" });
  // L'atome de droite, avec ses trois électrons.
  P.etape("souffle");
  atome(P, D, [-Math.PI / 4, Math.PI / 4, (3 * Math.PI) / 4]);
  // Le trajet de l'électron, de l'un à l'autre.
  P.etape("goutte");
  const pts = Array.from({ length: 41 }, (_, k): [number, number] => arc(0.08 + (0.84 * k) / 40));
  P.trace(pts, { pas: 4, r: 0.9, c: "gris", t0: 0, t1: 0.3 });
  const [ax, ay] = pts[40];
  const [bx, by] = pts[38];
  const L = Math.hypot(ax - bx, ay - by);
  const [ux, uy] = [(ax - bx) / L, (ay - by) / L];
  for (const s of [-1, 1]) P.ligne(ax, ay, ax - 9 * ux + s * 5 * uy, ay - 9 * uy - s * 5 * ux, { pas: 1.8, r: 0.9, c: "gris" });
  // L'électron arrivé : l'atome de droite en a gagné un.
  P.etape("carillon");
  P.bille(ARRIVEE[0], ARRIVEE[1], 5.4, "rose", 0);
  P.texte(ARRIVEE[0] + 18, ARRIVEE[1] - 8, "e⁻", { police: "sans", gras: true, taille: 15, c: "rose" });
  P.texte(D[0], 192, "réduction", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Les électrons se balancent sur leur orbite, chacun autour de son noyau ; le trajet s'allume de gauche à droite.
export const vie: Vie = vies.selon(
  [(p) => p.e === 3, vies.vague({ v: 70, ampl: 0.8, large: 120 })],
  [(p) => p.e > 0 && dist(p.x, p.y, G[0], G[1]) > 36 && dist(p.x, p.y, G[0], G[1]) < 62, vies.balance(G[0], G[1], { ampl: 0.12, v: 1.3 })],
  [(p) => p.e > 0 && dist(p.x, p.y, D[0], D[1]) > 36 && dist(p.x, p.y, D[0], D[1]) < 62, vies.balance(D[0], D[1], { ampl: 0.12, v: 1.3 })],
);
