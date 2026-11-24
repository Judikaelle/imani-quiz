/* 472643e9-e7c4-42fd-a4a6-782a5bba3dcb — Comment appelle-t-on, au baseball, un coup qui permet au batteur de faire le tour complet des bases et de marquer un point directement ? → Un home run. Le terrain en éventail et son losange : la balle part par-dessus la clôture, puis la course fait le tour des quatre bases, première, deuxième, troisième, et revient au marbre. */
import { aplat, lueur, poly, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "homerunbases";
// Le marbre en bas ; les bases à 45°, dans le sens de la course : première à droite, deuxième en haut, troisième à gauche.
const HX = 180, HY = 206, D = 74, K = D / Math.SQRT2;
const MARBRE: [number, number] = [HX, HY];
const BASES: [number, number][] = [[HX + K, HY - K], [HX, HY - 2 * K], [HX - K, HY - K]];
const CIRCUIT = [MARBRE, ...BASES, MARBRE];
const CX = HX, CY = HY - K;
const RC = 182; // la clôture, depuis le marbre
const cloture = (a: number): [number, number] => [HX + RC * Math.cos(a), HY - RC * Math.sin(a)];
const decale = ([ax, ay]: [number, number], [bx, by]: [number, number], u: number): [number, number] => [ax + (bx - ax) * u, ay + (by - ay) * u];
export const dessin: Dessin = (P) => {
  // Le décor : les lignes de jeu et la clôture du champ extérieur.
  P.ligne(HX, HY, ...cloture(Math.PI / 4), { pas: 3.2, r: 0.6, c: "vert" });
  P.ligne(HX, HY, ...cloture((3 * Math.PI) / 4), { pas: 3.2, r: 0.6, c: "vert" });
  P.trace(Array.from({ length: 31 }, (_, k) => cloture(Math.PI / 4 + (k * Math.PI) / 60)), { pas: 2.4, r: 0.85, c: "vert" });
  P.disque(CX, CY + 4, 4, { d: 1.6, r: 0.55, c: "pale" });
  // Les bases et le marbre.
  P.etape("goutte");
  for (const [x, y] of BASES) aplat(P, poly(4, x, y, 5.5, Math.PI / 4), "encre", { d: 1.1, r: 0.7, fond: 0.6, bord: 1.5 });
  aplat(P, [[HX - 5.5, HY - 5], [HX + 5.5, HY - 5], [HX + 5.5, HY], [HX, HY + 5.5], [HX - 5.5, HY]], "encre", { d: 1.1, r: 0.7, fond: 0.6, bord: 1.5 });
  // La balle, par-dessus la clôture.
  P.etape("souffle");
  const A = 0.585 * Math.PI, LB = RC + 16;
  const arc = Array.from({ length: 25 }, (_, k): [number, number] => {
    const u = k / 24;
    return [HX + LB * Math.cos(A) * u, HY - LB * Math.sin(A) * u - 14 * Math.sin(Math.PI * u)];
  });
  P.trace(arc.slice(1), { pas: 4.4, r: 0.65, c: "gris", t0: 0, t1: 0.35 });
  const [bx, by] = arc[arc.length - 1];
  P.bille(bx, by, 4.2, "gris", 0.35);
  // Le tour des bases, un côté du losange à la fois ; le dernier revient au marbre.
  for (let k = 0; k < 4; k++) {
    P.etape(k === 3 ? "carillon" : "goutte");
    const [a, b] = [CIRCUIT[k], CIRCUIT[k + 1]];
    P.ligne(...decale(a, b, 0.12), ...decale(a, b, 0.88), { pas: 2.4, r: 1.1, c: "rose", t0: 0, t1: 0.25 });
  }
  P.texte(HX + 14, HY + 4, "home", { aligne: "left", police: "sans", gras: true, taille: 14, c: "rose" });
};
// Un coureur fait le tour du losange, dans le sens de la course.
export const vie: Vie = (p, _i, t) => (p.c === "rose" ? [0, 0, lueur(p, CX, CY, t, -0.3, 0.9), 1] : [0, 0, 1, 1]);
