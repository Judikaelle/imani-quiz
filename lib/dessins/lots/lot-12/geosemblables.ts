/* 19f908b8-c75a-4cb1-b89d-a7aadbba9e75 — Comment appelle-t-on, en géométrie, deux figures qui ont exactement la même forme, mais pas nécessairement la même taille ni la même orientation ? → Des figures semblables. Un triangle au milieu ; à gauche sa copie retournée, de même taille (isométriques) ; à droite une version plus grande et tournée, aux mêmes angles marqués (semblables). */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "geosemblables";

type Pt2 = [number, number];
// Le triangle de départ : 40° en A, 75° en B, 65° en C, base de longueur 1.
const RAD = Math.PI / 180;
const AC = Math.sin(75 * RAD) / Math.sin(65 * RAD);
const BASE: Pt2[] = [[0, 0], [1, 0], [AC * Math.cos(40 * RAD), -AC * Math.sin(40 * RAD)]];
const GB: Pt2 = [(BASE[0][0] + BASE[1][0] + BASE[2][0]) / 3, (BASE[0][1] + BASE[1][1] + BASE[2][1]) / 3];
/** Le triangle mis à l'échelle `s`, tourné de `rot` degrés, centré en (cx, cy). */
const place = (s: number, rot: number, cx: number, cy: number): Pt2[] =>
  BASE.map(([x, y]) => {
    const [dx, dy] = [(x - GB[0]) * s, (y - GB[1]) * s];
    const a = rot * RAD;
    return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
  });
const FIGURES = [
  { tri: place(76, 0, 78, 64), c: "encre" as Couleur, centre: [78, 64] as Pt2 },
  { tri: place(76, 180, 78, 152), c: "gris" as Couleur, centre: [78, 152] as Pt2 },
  { tri: place(150, -28, 250, 112), c: "rose" as Couleur, centre: [250, 112] as Pt2 },
];

/** Un triangle, et ses angles marqués : un arc en A, deux en B, trois en C. */
function triangle(P: Pinceau, tri: Pt2[], c: Couleur) {
  P.trace(tri, { ferme: true, pas: 1.6, r: 1.05, c, t0: 0, t1: 0.3 });
  tri.forEach(([x, y], k) => {
    const [u, w] = [tri[(k + 1) % 3], tri[(k + 2) % 3]];
    const a0 = Math.atan2(u[1] - y, u[0] - x);
    let da = Math.atan2(w[1] - y, w[0] - x) - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    for (let j = 0; j <= k; j++) {
      const rho = 10 + 3.6 * j;
      const n = Math.max(4, Math.round((Math.abs(da) * rho) / 1.5));
      for (let i = 0; i <= n; i++) {
        const a = a0 + (da * i) / n;
        P.point(x + rho * Math.cos(a), y + rho * Math.sin(a), 0.75, c, 0.3 + 0.03 * k);
      }
    }
  });
}

export const dessin: Dessin = (P) => {
  // Le triangle de départ.
  P.etape("souffle");
  triangle(P, FIGURES[0].tri, FIGURES[0].c);
  // Sa copie retournée, de même taille : isométriques.
  P.etape("goutte");
  triangle(P, FIGURES[1].tri, FIGURES[1].c);
  P.texte(78, 220, "isométriques", { police: "sans", gras: true, taille: 14, c: "gris" });
  // Plus grand et tourné, mais les mêmes angles : semblables.
  P.etape("carillon");
  triangle(P, FIGURES[2].tri, FIGURES[2].c);
  P.texte(250, 220, "semblables", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// La copie isométrique pivote sur place ; la semblable grandit et rapetisse, sans changer de forme.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 2) {
    const [cx, cy] = FIGURES[1].centre;
    const a = 0.12 * Math.sin(t * 1.1);
    const [dx, dy] = [p.x - cx, p.y - cy];
    return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
  }
  if (p.e === 3) {
    const [cx, cy] = FIGURES[2].centre;
    const s = 0.07 * Math.sin(t * 1.4);
    return [(p.x - cx) * s, (p.y - cy) * s, 1, 1];
  }
  return [0, 0, 1, 1];
};
