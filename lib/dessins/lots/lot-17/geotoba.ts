/* 6ce3f17d-0f92-4d78-a95f-58b81ed8ffee — Avec plus de 1 100 km², quel lac de caldeira est le plus grand lac volcanique du monde ? → Lac Toba. En coupe : le haut relief et le grand creux de la caldeira ; en pointillé, le sol que l'éruption d'il y a 74 000 ans a fait disparaître ; puis le lac qui emplit le creux, autour de son île. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geotoba";

const NIVEAU = 130;
// La surface du terrain, en coupe : le plateau, les deux parois de la caldeira, son fond, et l'île au milieu.
const SURFACE: [number, number][] = [
  [14, 158], [50, 128], [80, 98], [96, 82], [106, 112], [116, 178], [160, 184], [174, 140], [190, 122], [206, 126], [218, 142], [230, 184],
  [250, 178], [258, 112], [268, 82], [284, 98], [312, 126], [346, 156],
];
const sol = (x: number) => {
  for (let k = 1; k < SURFACE.length; k++) {
    const [[x0, y0], [x1, y1]] = [SURFACE[k - 1], SURFACE[k]];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return SURFACE[SURFACE.length - 1][1];
};
// Le lac : sous son niveau, au-dessus du fond.
const LAC = (x: number, y: number) => y > NIVEAU && x > 98 && x < 266 && y < sol(x) - 1.5;

export const dessin: Dessin = (P) => {
  // Le décor : rien.
  // Le terrain, et le creux de la caldeira : un bord net, une coupe qui s'efface en profondeur.
  P.etape("souffle");
  P.trace(SURFACE, { pas: 1.5, r: 0.85, c: "encre", t0: 0, t1: 0.3 });
  P.semer((x, y) => y > sol(x) + 1.5 && y < 208, [14, 80, 346, 208], {
    d: 2,
    r: 0.6,
    c: "gris",
    proba: (x, y) => 0.08 + 0.6 * Math.exp(-(y - sol(x)) / 14),
    t: (x) => (0.3 * x) / 360,
  });
  // Le sol d'avant, que l'éruption a fait disparaître.
  P.etape("tonnerre");
  P.ligne(96, 82, 268, 82, { pas: 5, r: 0.9, c: "orange", t0: 0, t1: 0.2 });
  for (const x of [136, 182, 228]) for (let k = 0; k < 4; k++) P.point(x, 90 + k * 7, 0.55 + 0.12 * k, "orange", 0.15 + 0.04 * k);
  P.texte(182, 62, "il y a 74 000 ans", { police: "sans", gras: true, taille: 14, c: "orange" });
  // Le lac qui emplit le creux, autour de l'île.
  P.etape("carillon");
  P.semer(LAC, [96, NIVEAU, 266, 186], { d: 1.4, r: 0.7, c: "bleu", proba: (_x, y) => (y < NIVEAU + 3 ? 1 : 0.4), t: (x) => (0.3 * Math.abs(x - 182)) / 86 });
  P.texte(182, 226, "Toba", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// La surface du lac ondule ; les éclats tombent dans le creux, encore et encore.
export const vie: Vie = vies.selon(
  [(p) => p.e === 3, (p, _i, t) => [0, 0.8 * Math.sin(t * 1.6 + p.x * 0.06) * (p.y < NIVEAU + 4 ? 1 : 0.4), 1, 1]],
  [(p) => p.e === 2 && p.y > 86, (_p, _i, t) => { const u = (t * 0.5) % 1; return [0, 10 * u, 1, 1 - u]; }],
);
