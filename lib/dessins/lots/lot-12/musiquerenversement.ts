/* 0d38c5d0-2da4-4e85-a3e8-7363f46e4551 — En harmonie, comment appelle-t-on le fait de placer à la basse une autre note de l'accord que sa fondamentale (par exemple la tierce), sans changer la nature de l'accord ? → Un renversement. Le même accord trois fois sur la portée : do-mi-sol, puis le do saute en haut (mi-sol-do), puis le mi (sol-do-mi) ; seule la basse, en rose, change. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "musiquerenversement";

// La portée de sol : mi, sol, si, ré, fa, de bas en haut ; un degré = 8.
const MI4 = 162, DEGRE = 8;
const LIGNES = Array.from({ length: 5 }, (_, k) => MI4 - 2 * k * DEGRE);
const DO4 = MI4 + 2 * DEGRE, SOL4 = MI4 - 2 * DEGRE, DO5 = MI4 - 5 * DEGRE, MI5 = MI4 - 7 * DEGRE;
// Les trois états de l'accord de do : la basse d'abord.
const ACCORDS = [
  { x: 96, notes: [DO4, MI4, SOL4], basse: "do" },
  { x: 190, notes: [MI4, SOL4, DO5], basse: "mi" },
  { x: 284, notes: [SOL4, DO5, MI5], basse: "sol" },
];

/** Une tête de note : une ellipse pleine, penchée comme sur une partition. */
const tete = (P: Pinceau, x: number, y: number, c: Couleur, t: number) => {
  const [rx, ry, a] = [8.5, 6, -0.38];
  P.semer(
    (px, py) => {
      const [dx, dy] = [px - x, py - y];
      const [u, v] = [dx * Math.cos(a) + dy * Math.sin(a), -dx * Math.sin(a) + dy * Math.cos(a)];
      return (u / rx) ** 2 + (v / ry) ** 2 <= 1;
    },
    [x - rx, y - rx, x + rx, y + rx],
    { d: 1, r: 0.75, c, t0: t, t1: t + 0.05 },
  );
};

/** La note qui saute : de la basse d'un accord au sommet du suivant. */
const saut = (P: Pinceau, [x0, y0]: [number, number], [x1, y1]: [number, number]) => {
  const [cx, cy] = [x0 + 14, y1 - 6];
  const courbe = (u: number): [number, number] => [(1 - u) ** 2 * x0 + 2 * u * (1 - u) * cx + u * u * x1, (1 - u) ** 2 * y0 + 2 * u * (1 - u) * cy + u * u * y1];
  for (let k = 0; k <= 34; k++) {
    const [x, y] = courbe(k / 34);
    P.point(x, y, 0.9, "gris", 0.01 * k);
  }
  const [bx, by] = courbe(0.9);
  const n = Math.hypot(x1 - bx, y1 - by);
  const [ux, uy] = [(x1 - bx) / n, (y1 - by) / n];
  for (const s of [-1, 1]) P.ligne(x1, y1, x1 - 7 * ux + 5 * uy * s, y1 - 7 * uy - 5 * ux * s, { pas: 1.4, r: 0.9, c: "gris", t0: 0.34, t1: 0.36 });
};

export const dessin: Dessin = (P) => {
  // Le décor : la portée, et la ligne du do grave.
  for (const y of LIGNES) P.ligne(28, y, 332, y, { pas: 3, r: 0.6, c: "pale" });
  P.ligne(ACCORDS[0].x - 14, DO4, ACCORDS[0].x + 14, DO4, { pas: 2.4, r: 0.6, c: "gris" });
  ACCORDS.forEach(({ x, notes, basse }, k) => {
    // Le saut de la note grave, d'un accord au suivant.
    if (k > 0) {
      P.etape("goutte");
      saut(P, [ACCORDS[k - 1].x + 13, ACCORDS[k - 1].notes[0] - 4], [x - 13, notes[2] - 3]);
    }
    // L'accord : sa basse en rose, nommée dessous.
    P.etape(k === ACCORDS.length - 1 ? "carillon" : "goutte");
    notes.forEach((y, j) => tete(P, x, y, j === 0 ? "rose" : "encre", 0.06 * j));
    P.texte(x, 214, basse, { police: "sans", gras: true, taille: 18, c: "rose" });
  });
};

// L'accord sonne trois fois de suite, à chaque état ; sa basse ressort plus fort.
export const vie: Vie = (p, _i, t) => {
  const k = Math.floor(t * 1.1) % ACCORDS.length;
  if (p.e !== 1 + 2 * k) return [0, 0, 1, 1];
  return [0, 0, p.c === "rose" ? 1.6 : 1.3, 1];
};
