/* fa518fec-3106-4732-98e1-b14aab215785 — Le fait que deux phénomènes évoluent ensemble (soient corrélés) ne prouve pas : → Que l'un cause l'autre. Deux courbes qui montent ensemble, creux pour creux ; une flèche de l'une à l'autre — « l'une cause l'autre » —, barrée au carillon. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur } from "@/lib/dessins/planche";
export const nom = "psycorrelation";

const X0 = 44, Y0 = 196, N = 13;
// Les mêmes creux et les mêmes bosses pour les deux : c'est ce qui les dit corrélées.
const BRUIT = [0, 9, -4, 6, -8, 3, 10, -5, 2, 8, -6, 4, 0];
const courbe = (haut: number): [number, number][] => Array.from({ length: N }, (_, k): [number, number] => [X0 + 12 + k * 22, haut - 6 * k - BRUIT[k]]);
const A = courbe(116), B = courbe(178);
const KF = 6;

export const dessin: Dessin = (P) => {
  // Le décor : les deux axes du graphique.
  P.ligne(X0, 30, X0, Y0, { pas: 3.2, r: 0.6, c: "pale" });
  P.ligne(X0, Y0, 336, Y0, { pas: 3.2, r: 0.6, c: "pale" });
  // Les deux courbes, l'une puis l'autre.
  for (const [pts, c] of [[A, "bleu"], [B, "orange"]] as [[number, number][], Couleur][]) {
    P.etape("souffle");
    P.trace(pts, { pas: 2.2, r: 0.7, c, t0: 0, t1: 0.4 });
    pts.forEach(([x, y], k) => P.bille(x, y, 3.2, c, (0.4 * k) / N));
  }
  // « L'une cause l'autre » : la flèche.
  const [ax, ay] = A[KF], [, by] = B[KF];
  P.etape("goutte");
  P.ligne(ax, ay + 8, ax, by - 8, { pas: 2, r: 1, c: "encre", t0: 0, t1: 0.2 });
  P.trace([[ax - 6, by - 15], [ax, by - 8], [ax + 6, by - 15]], { pas: 1.6, r: 1, c: "encre", t0: 0.2, t1: 0.25 });
  // Ce qui n'est pas prouvé : la flèche barrée.
  P.etape("carillon");
  const [cx, cy] = [ax, (ay + by) / 2];
  P.ligne(cx - 14, cy - 14, cx + 14, cy + 14, { pas: 1.5, r: 1.3, c: "rose", t0: 0, t1: 0.15 });
  P.ligne(cx + 14, cy - 14, cx - 14, cy + 14, { pas: 1.5, r: 1.3, c: "rose", t0: 0.12, t1: 0.27 });
  P.texte(cx, Y0 + 22, "pas une preuve", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Les deux courbes ondulent d'un même mouvement : elles évoluent ensemble.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1 || p.e === 2) return [0, 3 * Math.sin(t * 1.4 - (p.x - X0) * 0.025), 1, 1];
  if (p.e === 4) return [0, 0, 1 + 0.15 * Math.max(0, Math.sin(t * 2.2)), 1];
  return [0, 0, 1, 1];
};
