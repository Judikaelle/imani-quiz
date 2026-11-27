/* 55bda665-dc8a-4e1c-8a69-e54b190a6d4e — Quel organe végétal est principalement responsable de l'absorption de l'eau et des nutriments minéraux du sol ? → La racine. Une plante coupée par la surface du sol : la racine descend parmi des gouttes d'eau, et ses poils absorbants, près des pointes, viennent les chercher. */
import { aplat, distSeg, proche, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "botaniqueracine";

const SOL = 96, CX = 180;
// La racine principale, puis quatre latérales : chacune part de la principale et s'effile.
const PIVOT: [number, number][] = [[CX, SOL], [CX + 2, 130], [CX - 1, 165], [CX + 1, 206]];
const LATERALES: [number, number][][] = [
  [[CX + 1, 116], [156, 130], [128, 152]],
  [[CX + 2, 124], [206, 138], [236, 160]],
  [[CX, 150], [160, 166], [140, 192]],
  [[CX, 158], [202, 174], [222, 198]],
];
// Les gouttes d'eau du sol, entre les racines.
const GOUTTES: [number, number][] = [[110, 124], [150, 112], [250, 128], [118, 186], [158, 210], [210, 214], [246, 184], [204, 108]];

/** Une racine qui s'effile, de la largeur w0 à sa base à w1 à sa pointe. */
function racine(P: Pinceau, pts: [number, number][], w0: number, w1: number) {
  const lg = pts.slice(1).map((q, k) => Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1]));
  const total = lg.reduce((a, b) => a + b, 0);
  // La largeur au point le plus proche, et la distance à l'axe.
  const mesure = (x: number, y: number) => {
    let best = Infinity, w = w1, cum = 0;
    for (let k = 0; k < lg.length; k++) {
      const d = distSeg(x, y, pts[k], pts[k + 1]);
      if (d < best) {
        const [ax, ay] = pts[k], [bx, by] = pts[k + 1];
        const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (lg[k] * lg[k])));
        best = d;
        w = w0 + (w1 - w0) * ((cum + u * lg[k]) / total);
      }
      cum += lg[k];
    }
    return { d: best, w };
  };
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  P.semer(
    (x, y) => { const m = mesure(x, y); return m.d <= m.w; },
    [Math.min(...xs) - w0, Math.min(...ys) - w0, Math.max(...xs) + w0, Math.max(...ys) + w0],
    { d: 1.1, r: 0.7, c: "encre", proba: (x, y) => { const m = mesure(x, y); return m.d > m.w - 1.3 ? 1 : 0.35; }, t: (_x, y) => (0.3 * (y - SOL)) / 110 },
  );
}

/** Des poils absorbants le long du dernier tiers d'une racine, de part et d'autre. */
function poils(P: Pinceau, pts: [number, number][], de: number) {
  const [a, b] = [pts[pts.length - 2], pts[pts.length - 1]];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ux, uy] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  for (let s = de; s <= L - 4; s += 3) {
    const [x, y] = [a[0] + ux * s, a[1] + uy * s];
    for (const k of [-1, 1]) {
      const long = 6 + 2 * P.rng();
      P.ligne(x - k * uy * 1.5, y + k * ux * 1.5, x - k * uy * (1.5 + long), y + k * ux * (1.5 + long), { pas: 1.3, r: 0.5, c: "rose", t0: (0.3 * s) / L, t1: (0.3 * s) / L + 0.05 });
    }
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : la surface du sol.
  P.ligne(24, SOL, 336, SOL, { pas: 2.6, r: 0.8, c: "gris" });
  for (let x = 30; x <= 330; x += 9) P.point(x + 3 * P.rng(), SOL + 4 + 3 * P.rng(), 0.6, "pale");
  // La plante, au-dessus : la tige et deux feuilles.
  P.etape("souffle");
  P.ligne(CX, SOL, CX, 30, { pas: 1.4, r: 1, c: "vert" });
  aplat(P, [[CX, 70], [150, 52], [124, 58], [146, 72]], "vert", { d: 1.3, r: 0.65 });
  aplat(P, [[CX, 52], [212, 34], [238, 38], [214, 54]], "vert", { d: 1.3, r: 0.65 });
  // L'eau du sol.
  P.etape("goutte");
  GOUTTES.forEach(([x, y], k) =>
    P.semer((px, py) => Math.hypot(px - x, py - y) <= 3.4 || (py < y && py > y - 8 && Math.abs(px - x) < 3.4 * (1 - (y - py) / 8)), [x - 4, y - 9, x + 4, y + 4], {
      d: 0.9,
      r: 0.6,
      c: "bleu",
      t: () => 0.04 * k,
    }),
  );
  // La racine descend, et se ramifie.
  P.etape("goutte");
  racine(P, PIVOT, 5, 1.6);
  LATERALES.forEach((l) => racine(P, l, 2.6, 1));
  // La réponse : la racine, avec ses poils absorbants près des pointes.
  P.etape("carillon");
  poils(P, PIVOT, 8);
  LATERALES.forEach((l) => poils(P, l, 4));
  P.texte(292, 156, "la racine", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// La plante boit : les gouttes glissent vers la racine et reviennent ; la plante se balance sur sa tige.
export const vie: Vie = vies.selon(
  [
    (p) => p.c === "bleu",
    (p, _i, t) => {
      const k = proche(p.x, p.y, GOUTTES);
      const [x, y] = GOUTTES[k];
      const [dx, dy] = [CX - x, 160 - y];
      const n = Math.hypot(dx, dy);
      const s = 2.5 * (1 - Math.cos(t * 1.4 + k * 0.9));
      return [(dx / n) * s, (dy / n) * s, 1, 1];
    },
  ],
  [(p) => p.c === "vert", vies.balance(CX, SOL, { ampl: 0.03, v: 1.1 })],
);
