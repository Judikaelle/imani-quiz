/* d2aa8eec-0770-4a5a-a9df-70c3d1b12bec — Quel mathématicien français du XVIIe siècle a énoncé le principe d'optique « du moindre temps », selon lequel la lumière va d'un point à un autre par le trajet le plus rapide ? → Pierre de Fermat. Une lampe dans l'air, un point dans l'eau : la ligne droite est la plus courte, mais la lumière prend le trajet le plus rapide, qui se brise à la surface — la réfraction. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "optiquefermat";

// La lampe dans l'air, le point dans l'eau, la surface entre les deux.
const A: [number, number] = [52, 40];
const B: [number, number] = [300, 206];
const SURFACE = 112;
// La lumière va 1,33 fois moins vite dans l'eau que dans l'air.
const N_EAU = 1.33;
// Le point où elle traverse : celui qui rend le trajet le plus rapide — le principe lui-même, cherché pas à pas.
const temps = (x: number) => Math.hypot(x - A[0], SURFACE - A[1]) + N_EAU * Math.hypot(B[0] - x, B[1] - SURFACE);
const XI = Array.from({ length: 2481 }, (_, k) => A[0] + k * 0.1).reduce((m, x) => (temps(x) < temps(m) ? x : m));
const I: [number, number] = [XI, SURFACE];
const L1 = Math.hypot(I[0] - A[0], I[1] - A[1]);
const L2 = Math.hypot(B[0] - I[0], B[1] - I[1]);

export const dessin: Dessin = (P) => {
  // Le décor : l'eau, serrée sous sa surface et qui s'éclaircit en profondeur.
  P.ligne(20, SURFACE, 340, SURFACE, { pas: 2.6, r: 0.75, c: "bleu" });
  P.semer((_x, y) => y > SURFACE + 2, [20, SURFACE, 340, 226], {
    d: 3,
    r: 0.6,
    c: "bleu",
    proba: (_x, y) => 0.015 + 0.9 * Math.exp(-(y - SURFACE) / 9),
  });
  // La lampe.
  P.etape("goutte");
  P.bille(A[0], A[1], 7, "jaune", 0);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    P.ligne(A[0] + 10 * Math.cos(a), A[1] + 10 * Math.sin(a), A[0] + 15 * Math.cos(a), A[1] + 15 * Math.sin(a), { pas: 1.6, r: 0.7, c: "orange", t0: 0.05 });
  }
  // Le point à atteindre, dans l'eau.
  P.etape("goutte");
  P.bille(B[0], B[1], 5, "encre", 0);
  // La ligne droite : la plus courte, mais pas la plus rapide.
  P.etape("faux");
  P.ligne(A[0] + 8, A[1] + 5, B[0] - 6, B[1] - 4, { pas: 4.6, r: 0.9, c: "gris", t0: 0, t1: 0.3 });
  P.texte(186, 170, "plus court", { police: "sans", gras: true, taille: 14, c: "gris", aligne: "right" });
  // La réponse : le trajet le plus rapide, plus long dans l'air où l'on va vite, brisé à la surface.
  P.etape("carillon");
  P.ligne(A[0] + 3, A[1] + 7, I[0], I[1], { pas: 2, r: 1.3, c: "rose", t0: 0, t1: 0.2 });
  P.ligne(I[0], I[1], B[0] - 4, B[1] - 3, { pas: 2, r: 1.3, c: "rose", t0: 0.2, t1: 0.35 });
  P.texte(122, 50, "plus rapide", { police: "sans", gras: true, taille: 15, c: "rose", aligne: "left" });
};

// Un éclat de lumière court sur le trajet rose, de la lampe au point ; la lampe brille.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1) return [0, 0, 1 + 0.12 * Math.sin(t * 3), 1];
  if (p.c !== "rose") return [0, 0, 1, 1];
  const s = p.y <= SURFACE + 0.5 ? Math.hypot(p.x - A[0], p.y - A[1]) : L1 + Math.hypot(p.x - I[0], p.y - I[1]);
  const front = ((t * 110) % (L1 + L2 + 80)) - 20;
  return [0, 0, 1 + 0.9 * Math.exp(-((s - front) ** 2) / 120), 1];
};
