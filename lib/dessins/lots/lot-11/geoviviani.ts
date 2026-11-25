/* 1d981e38-5516-43bf-b764-d0a941c584b3 — Quel théorème de géométrie, dû à un disciple de Galilée, énonce que pour tout point intérieur à un triangle équilatéral, la somme des distances de ce point aux trois côtés est constante ? → Le théorème de Viviani. Un point dans un triangle équilatéral, ses trois distances aux côtés, puis les mêmes mises bout à bout : elles font juste la hauteur du triangle — et le restent quand le point se promène. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur } from "@/lib/dessins/planche";
export const nom = "geoviviani";

// Le triangle équilatéral : côté 200, hauteur 100√3.
const COTE = 200, H = 100 * Math.sqrt(3);
const BAS = 214, XA = 34;
const A: [number, number] = [XA, BAS], B: [number, number] = [XA + COTE, BAS], C: [number, number] = [XA + COTE / 2, BAS - H];
// Le point, et la colonne où ses trois distances s'empilent.
const P0: [number, number] = [104, 152];
const XCOL = 280;
// Chaque côté : son origine, sa direction, sa normale intérieure, et la couleur de sa distance.
const COTES = ([[A, B], [B, C], [C, A]] as const).map(([Q, R], k) => {
  const L = Math.hypot(R[0] - Q[0], R[1] - Q[1]);
  const s: [number, number] = [(R[0] - Q[0]) / L, (R[1] - Q[1]) / L];
  const n: [number, number] = [s[1], -s[0]]; // intérieure : le triangle tourne dans le sens des aiguilles (y vers le bas)
  const d = (P0[0] - Q[0]) * n[0] + (P0[1] - Q[1]) * n[1];
  const pied: [number, number] = [P0[0] - d * n[0], P0[1] - d * n[1]];
  const c: Couleur = (["bleu", "vert", "orange"] as const)[k];
  return { s, n, d, pied, c };
});
// Où commence chaque distance dans la colonne, depuis le bas.
const DEBUT = [0, COTES[0].d, COTES[0].d + COTES[1].d];

// La promenade du point : un petit tour, qui reste loin des côtés.
const promenade = (t: number): [number, number] => [9 * Math.cos(t * 0.9), 7 * Math.sin(t * 0.9)];
const pp = (a: [number, number], b: [number, number]) => a[0] * b[0] + a[1] * b[1];

export const dessin: Dessin = (P) => {
  // Le décor : la base prolongée jusqu'à la colonne, et le niveau du sommet.
  P.ligne(B[0] + 6, BAS, XCOL + 16, BAS, { pas: 3.4, r: 0.55, c: "pale" });
  P.ligne(C[0] + 8, C[1], XCOL + 16, C[1], { pas: 3.4, r: 0.55, c: "pale" });
  // Le triangle équilatéral.
  P.etape("souffle");
  P.trace([A, B, C], { ferme: true, pas: 1.9, r: 1.05, c: "encre", t0: 0, t1: 0.3 });
  // Le point, n'importe où dedans.
  P.etape("goutte");
  P.bille(P0[0], P0[1], 4.2, "encre", 0);
  // Ses trois distances aux côtés, chacune reportée aussitôt dans la colonne.
  COTES.forEach(({ s, pied, d, c }, k) => {
    P.etape("goutte");
    P.ligne(P0[0], P0[1], pied[0], pied[1], { pas: 2, r: 1.25, c, t0: 0, t1: 0.15 });
    // L'angle droit, au pied.
    const [ux, uy] = [(P0[0] - pied[0]) / d, (P0[1] - pied[1]) / d];
    const q = 5;
    P.trace([[pied[0] + s[0] * q, pied[1] + s[1] * q], [pied[0] + s[0] * q + ux * q, pied[1] + s[1] * q + uy * q], [pied[0] + ux * q, pied[1] + uy * q]], { pas: 1.6, r: 0.55, c });
    const y0 = BAS - DEBUT[k];
    P.ligne(XCOL, y0, XCOL, y0 - d, { pas: 2.2, r: 1.6, c, t0: 0.15, t1: 0.3 });
    P.ligne(XCOL - 5, y0, XCOL + 5, y0, { pas: 2, r: 0.8, c, t0: 0.15 });
  });
  // La réponse : bout à bout, elles font la hauteur du triangle.
  P.etape("carillon");
  P.ligne(C[0], C[1] + 3, C[0], BAS - 2, { pas: 4.2, r: 0.9, c: "rose", t0: 0, t1: 0.25 });
  P.ligne(XCOL - 5, C[1], XCOL + 5, C[1], { pas: 2, r: 0.9, c: "rose" });
  P.trace([[XCOL + 12, BAS], [XCOL + 16, BAS], [XCOL + 16, C[1]], [XCOL + 12, C[1]]], { pas: 2, r: 0.85, c: "rose", t0: 0, t1: 0.25 });
  P.texte(XCOL + 22, BAS - H / 2, "= h", { police: "titre", taille: 24, c: "rose", aligne: "left" });
  P.texte(C[0] + 9, BAS - H * 0.62, "h", { police: "titre", taille: 20, c: "rose", aligne: "left" });
};

// Le point se promène ; ses trois distances changent, et la colonne qu'elles font ne bouge pas d'un cran à son sommet.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 2) return [...promenade(t), 1, 1];
  if (p.e < 3 || p.e > 5) return [0, 0, 1, 1];
  const k = p.e - 3;
  const { s, d, pied } = COTES[k];
  const D = promenade(t);
  if (p.x < XCOL - 20) {
    // Sur la distance dans le triangle : le point bouge avec le point, le pied glisse le long du côté.
    const u = Math.max(0, Math.min(1, pp([pied[0] - p.x, pied[1] - p.y], [pied[0] - P0[0], pied[1] - P0[1]]) / (d * d)));
    const g = pp(D, s);
    return [u * D[0] + (1 - u) * g * s[0], u * D[1] + (1 - u) * g * s[1], 1, 1];
  }
  // Dans la colonne : chaque tronçon prend sa nouvelle longueur, et la somme reste la hauteur.
  const nv = COTES.map((c) => c.d + pp(D, c.n));
  const debut = nv.slice(0, k).reduce((a, b) => a + b, 0);
  const u = Math.max(0, Math.min(1, (BAS - DEBUT[k] - p.y) / d));
  return [0, BAS - (debut + u * nv[k]) - p.y, 1, 1];
};
