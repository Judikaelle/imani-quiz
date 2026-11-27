/* a88a71fd-7fbe-4b95-aebf-84e4df9af98e — Quel style artistique et architectural, en vogue dans les années 1920-1930, se distingue par des formes géométriques épurées et des matériaux luxueux, illustré notamment par le Chrysler Building à New York ? → L'Art déco. Le Chrysler Building monte, ses arcs en gradins s'empilent, percés de fenêtres en triangle, jusqu'à la flèche ; « Art déco » et « Paris, 1925 », l'exposition qui lui a donné son nom. */
import { dansPoly, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "decochrysler";

const CX = 120;
// La couronne : des arcs en gradins, chacun plus étroit et plus haut que le précédent.
const Y0 = 136, N = 5;
const ARCS = Array.from({ length: N }, (_, k) => ({ w: 27 - 3.8 * k, h: 48.8 - 4 * k, y: Y0 - 14 * k }));
// Un point de l'arc k à l'angle a (0 à droite, π à gauche), à la fraction s de sa taille.
const sur = (k: number, a: number, s: number): [number, number] => [CX + s * ARCS[k].w * Math.cos(a), ARCS[k].y - s * ARCS[k].h * Math.sin(a)];
const SOMMET = ARCS[N - 1].y - ARCS[N - 1].h;

export const dessin: Dessin = (P) => {
  // Le décor : la rue.
  P.ligne(20, 228, 340, 228, { pas: 3.4, r: 0.6, c: "pale" });

  // La tour : deux retraits, des rangées de fenêtres.
  P.etape("souffle");
  for (const [x0, x1, y0, y1] of [[83, 157, 202, 228], [88, 152, 172, 202], [CX - 27, CX + 27, Y0, 172]]) {
    P.trace([[x0, y1], [x0, y0], [x1, y0], [x1, y1]], { pas: 1.4, r: 0.8, c: "encre", t0: 0, t1: 0.2 });
    for (let x = x0 + 6; x < x1 - 2; x += 6) P.ligne(x, y0 + 4, x, y1 - 3, { pas: 3.2, r: 0.55, c: "gris", t0: 0.1, t1: 0.3 });
    P.semer((x) => x > x1 - 12, [x0, y0, x1, y1], { d: 2, r: 0.6, c: "encre", proba: () => 0.35, t0: 0.1, t1: 0.3 });
  }

  // La couronne : un arc, puis ses fenêtres en triangle, gradin par gradin.
  ARCS.forEach(({ w, h, y }, k) => {
    P.etape("tic");
    P.trace(Array.from({ length: 31 }, (_, j) => sur(k, (Math.PI * j) / 30, 1)), { pas: 1.2, r: 0.85, c: "encre", t0: 0, t1: 0.15 });
    // Les fenêtres en triangle, dans le gradin sous l'arc, pointées vers le dehors.
    for (const a of [0.3 * Math.PI, 0.5 * Math.PI, 0.7 * Math.PI]) {
      const tri = [sur(k, a - 0.1, 0.8), sur(k, a + 0.1, 0.8), sur(k, a, 0.96)];
      P.semer((x, yy) => dansPoly(x, yy, tri), [CX - w, y - h, CX + w, y], { d: 0.65, r: 0.6, c: "jaune", t0: 0.1, t1: 0.2 });
    }
    // Le bas du premier gradin.
    if (k === 0) {
      P.trace(Array.from({ length: 31 }, (_, j) => sur(0, (Math.PI * j) / 30, 0.78)), { pas: 1.5, r: 0.6, c: "encre", t0: 0.05, t1: 0.15 });
      // Sous lui, les fenêtres de la tour continuent.
      for (let x = CX - 15; x <= CX + 15; x += 6) {
        const u = (x - CX) / (0.78 * w);
        P.ligne(x, y - 0.78 * h * Math.sqrt(1 - u * u) + 4, x, y - 3, { pas: 3.2, r: 0.55, c: "gris", t0: 0.1, t1: 0.2 });
      }
    }
  });

  // La réponse : la flèche, et le nom du style.
  P.etape("carillon");
  P.semer((x, y) => y > 16 && y < SOMMET + 1 && Math.abs(x - CX) < 0.4 + (3.2 * (y - 16)) / (SOMMET - 16), [CX - 4, 14, CX + 4, SOMMET + 2], {
    d: 0.8,
    r: 0.65,
    c: "encre",
    t: (_x, y) => (0.25 * (SOMMET - y)) / (SOMMET - 16),
  });
  P.texte(262, 104, "Art déco", { police: "titre", taille: 34, c: "rose" });
  P.texte(262, 142, "Paris, 1925", { police: "sans", gras: true, taille: 15, c: "encre" });
};

// Une lueur fait le tour de la couronne, de fenêtre en fenêtre.
export const vie: Vie = vies.lueur(CX, Y0, { filtre: (p) => p.c === "jaune", v: 0.3, ampl: 0.9 });
