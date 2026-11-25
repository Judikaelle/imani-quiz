/* 94a9119d-46a7-4653-9506-37b7262d63ee — Comment appelle-t-on la grandeur physique qui mesure la masse contenue dans un volume donné d'une substance ? → La masse volumique. Un iceberg flotte dans l'eau : ses points sont plus clairsemés que ceux de l'eau autour, et seule sa pointe dépasse — ρ glace < ρ eau. */
import { dansPoly, distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "glaceiceberg";

const SURFACE = 104;
// L'iceberg : une petite pointe au-dessus de l'eau, tout le reste dessous.
const ICEBERG: [number, number][] = [
  [148, SURFACE], [158, 90], [166, 92], [176, 74], [186, 84], [194, 80], [208, SURFACE],
  [226, 112], [236, 130], [252, 142], [246, 166], [252, 184], [232, 198], [212, 214], [186, 208], [160, 216], [142, 200], [120, 190], [124, 168], [108, 150], [120, 126], [132, 116],
];
const dansGlace = (x: number, y: number) => dansPoly(x, y, ICEBERG);

export const dessin: Dessin = (P) => {
  // L'eau : des points serrés, plus denses à la surface.
  P.etape("souffle");
  P.ligne(20, SURFACE, 340, SURFACE, { pas: 2.2, r: 0.8, c: "bleu" });
  P.semer((x, y) => y > SURFACE + 2 && !dansGlace(x, y) && distBord(x, y, ICEBERG) > 2.5, [20, SURFACE, 340, 222], {
    d: 3.1,
    r: 0.8,
    c: "bleu",
    proba: (_x, y) => 0.55 + 0.45 * Math.exp(-(y - SURFACE) / 30),
    t: (_x, y) => (0.3 * (y - SURFACE)) / 118,
  });
  // La glace sous l'eau : un bord net, un dedans plus clairsemé que l'eau.
  P.etape("souffle");
  const dessous = ICEBERG.slice(6).concat([ICEBERG[0]]);
  P.trace(dessous, { pas: 1.6, r: 0.85, c: "encre", t0: 0, t1: 0.3 });
  P.semer((x, y) => y > SURFACE + 2 && dansGlace(x, y) && distBord(x, y, ICEBERG) > 3, [108, SURFACE, 252, 216], { d: 5.4, r: 0.7, c: "gris", t: (_x, y) => (0.3 * (y - SURFACE)) / 110 });
  // La pointe qui dépasse : la glace flotte.
  P.etape("carillon");
  P.trace(ICEBERG.slice(0, 7), { pas: 1.6, r: 0.85, c: "encre", t0: 0, t1: 0.2 });
  P.semer((x, y) => y < SURFACE - 2 && dansGlace(x, y) && distBord(x, y, ICEBERG) > 3, [148, 74, 208, SURFACE], { d: 5.4, r: 0.7, c: "gris" });
  P.texte(180, 40, "ρ glace < ρ eau", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// L'iceberg monte et descend d'un bloc ; la surface de l'eau ondule, de moins en moins en profondeur.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "encre" || p.c === "gris") return [0, 1.6 * Math.sin(t * 1.1), 1, 1];
  const amorti = Math.exp(-(p.y - SURFACE) / 40);
  return [0, 1.4 * amorti * Math.sin(t * 1.6 + p.x * 0.05), 1, 1];
};
