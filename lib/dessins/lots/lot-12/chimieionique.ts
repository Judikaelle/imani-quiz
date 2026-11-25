/* d698b4d8-f992-4a85-a92e-f9b47aca2835 — Quel type de liaison chimique unit le sodium et le chlore dans le sel de cuisine, une fois que le sodium a cédé un électron au chlore ? → La liaison ionique. Un électron passe du sodium au chlore ; le sodium devient « + », le chlore « − », et deux flèches roses les attirent l'un vers l'autre. */
import { sphere, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimieionique";

const NA: [number, number, number] = [96, 128, 34];
const CL: [number, number, number] = [266, 128, 40];
// Le chemin de l'électron : du bord du sodium, par-dessus, jusqu'au bord du chlore.
const DEPART: [number, number] = [NA[0] + 29, NA[1] - 29];
const ARRIVEE: [number, number] = [CL[0] - 33, CL[1] - 33];
const ARC = Array.from({ length: 41 }, (_, k): [number, number] => {
  const u = k / 40;
  return [DEPART[0] + (ARRIVEE[0] - DEPART[0]) * u, DEPART[1] + (ARRIVEE[1] - DEPART[1]) * u - 58 * Math.sin(Math.PI * u)];
});
const Y = NA[1];

export const dessin: Dessin = (P) => {
  // Le sodium, puis le chlore.
  P.etape("souffle");
  sphere(P, NA[0], NA[1], NA[2], "gris", "encre");
  P.texte(NA[0], 190, "Na", { police: "sans", gras: true, taille: 18, c: "encre" });
  P.etape("souffle");
  sphere(P, CL[0], CL[1], CL[2], "vert", "encre");
  P.texte(CL[0], 190, "Cl", { police: "sans", gras: true, taille: 18, c: "encre" });
  // Le sodium cède son électron : il quitte sa place et gagne le chlore.
  P.etape("goutte");
  P.cercle(DEPART[0], DEPART[1], 5, { pas: 1.5, r: 0.7, c: "gris" });
  ARC.slice(3, -4).forEach(([x, y], k) => P.point(x, y, 0.9, "gris", 0.008 * k));
  const [ax, ay] = ARC[36];
  const [bx, by] = ARC[33];
  const n = Math.hypot(ax - bx, ay - by);
  const [ux, uy] = [(ax - bx) / n, (ay - by) / n];
  for (const s of [-1, 1]) P.ligne(ax, ay, ax - 7 * ux + 5 * uy * s, ay - 7 * uy - 5 * ux * s, { pas: 1.5, r: 0.9, c: "gris", t0: 0.3, t1: 0.32 });
  P.bille(ARRIVEE[0], ARRIVEE[1], 5.5, "encre", 0.34);
  // Le sodium devient positif, le chlore négatif.
  P.etape("goutte");
  P.texte(NA[0] - 30, NA[1] - 34, "+", { police: "titre", taille: 34, c: "encre" });
  P.etape("goutte");
  P.texte(CL[0] + 38, CL[1] - 38, "−", { police: "titre", taille: 34, c: "encre" });
  // Les charges opposées s'attirent : la liaison ionique.
  P.etape("carillon");
  const [a, b] = [NA[0] + NA[2] + 6, CL[0] - CL[2] - 6];
  const m = (a + b) / 2;
  for (const [x0, x1] of [[a, m - 5], [b, m + 5]]) {
    P.ligne(x0, Y, x1, Y, { pas: 1.5, r: 1.1, c: "rose", t0: 0, t1: 0.2 });
    const s = Math.sign(x1 - x0);
    for (const v of [-1, 1]) P.ligne(x1, Y, x1 - 7 * s, Y + 6 * v, { pas: 1.4, r: 1.05, c: "rose", t0: 0.2, t1: 0.24 });
  }
  P.texte(180, 220, "liaison ionique", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Les deux ions se rapprochent et s'écartent, tenus par leur attraction ; une lueur
// refait le chemin de l'électron, du sodium vers le chlore.
export const vie: Vie = (p, _i, t) => {
  const s = 0.5 - 0.5 * Math.cos(t * 1.7);
  if (p.e === 1 || (p.e === 6 && p.x < 180)) return [2.2 * s, 0, 1, 1];
  if (p.e === 2 || (p.e === 6 && p.x > 180)) return [-2.2 * s, 0, 1, 1];
  if (p.e === 3 && p.c === "gris") {
    const u = p.x - (DEPART[0] + ((t * 70) % (ARRIVEE[0] - DEPART[0] + 60)) - 20);
    return [0, 0, 1 + 0.9 * Math.exp(-(u * u) / 120), 1];
  }
  return [0, 0, 1, 1];
};
