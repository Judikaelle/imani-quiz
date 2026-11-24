/* cecbbacb-f7b7-4bd4-b493-b0d2651e8c32 — Quel mathématicien grec est célèbre pour son théorème reliant les trois côtés d'un triangle rectangle ? → Pythagore. Un triangle 3-4-5 et les carrés de ses côtés, en points comptés : 9 + 16 = 25, le carré de l'hypoténuse. */
import type { Couleur } from "@/lib/dessins/planche";
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "pythagore";
const U = 18, CX = 144, CY = 147;
const pt = (a: number, b: number): [number, number] => [CX + a * U, CY + b * U];
const A = pt(0, -3), B = pt(4, 0), C = pt(0, 0);
// Chaque carré : son origine, ses deux côtés (en unités), son nombre de cases.
type Carre = { o: [number, number]; u: [number, number]; v: [number, number]; n: number; c: Couleur };
const CARRES: Carre[] = [
  { o: pt(-3, -3), u: [1, 0], v: [0, 1], n: 3, c: "bleu" },
  { o: pt(0, 0), u: [1, 0], v: [0, 1], n: 4, c: "bleu" },
  { o: A, u: [4 / 5, 3 / 5], v: [3 / 5, -4 / 5], n: 5, c: "rose" },
];
const coin = (q: Carre, i: number, j: number): [number, number] => [q.o[0] + (i * q.u[0] + j * q.v[0]) * U, q.o[1] + (i * q.u[1] + j * q.v[1]) * U];
const centre = (q: Carre) => coin(q, q.n / 2, q.n / 2);
export const dessin: Dessin = (P) => {
  P.etape("goutte");
  P.trace([A, B, C], { ferme: true, pas: 2.2, r: 1, c: "encre" });
  P.trace([pt(0, -0.6), pt(0.6, -0.6), pt(0.6, 0)], { pas: 1.8, r: 0.6, c: "encre" });
  CARRES.forEach((q, k) => {
    P.etape(k === 2 ? "carillon" : "goutte");
    P.trace([coin(q, 0, 0), coin(q, q.n, 0), coin(q, q.n, q.n), coin(q, 0, q.n)], { ferme: true, pas: 2.6, r: 0.7, c: q.c, t0: 0, t1: 0.15 });
    let m = 0;
    for (let i = 0; i < q.n; i++) for (let j = 0; j < q.n; j++) P.point(...coin(q, i + 0.5, j + 0.5), 3.3, q.c, 0.15 + 0.012 * m++);
  });
  P.texte(pt(-3, 0)[0] - 14, pt(0, -1.5)[1] + 8, "9", { police: "titre", taille: 22, c: "bleu" });
  P.texte(pt(4, 0)[0] + 20, pt(0, 2)[1] + 8, "16", { police: "titre", taille: 22, c: "bleu" });
  P.texte(coin(CARRES[2], 5, 5)[0] + 24, centre(CARRES[2])[1] + 10, "25", { police: "titre", taille: 28, c: "rose" });
};
// Les trois carrés s'allument tour à tour : 9, 16, puis 25.
export const vie: Vie = vies.tour(CARRES.map(centre), { filtre: (p) => p.c !== "encre", v: 1.2, ampl: 1.3 });
