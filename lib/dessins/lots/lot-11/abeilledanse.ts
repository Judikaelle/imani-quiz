/* b8e3e8e4-896e-4c2b-aac9-3b21fcaa0569 — Quel scientifique autrichien a décrypté la « danse frétillante » des abeilles, démontrant qu'elle communique la direction et la distance d'une source de nourriture, ce qui lui valut le prix Nobel en 1973 ? → Karl von Frisch. Dehors, la fleur est à un certain angle du soleil vu de la ruche ; sur le rayon, l'abeille frétille en ligne droite au même angle de la verticale, entre ses deux boucles. */
import { dansPoly, dist, poly, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "abeilledanse";

// L'angle entre le soleil et la fleur — le même, dehors et sur le rayon.
const ALPHA = (40 * Math.PI) / 180;
const DIR: [number, number] = [Math.sin(ALPHA), -Math.cos(ALPHA)];
const NOR: [number, number] = [-DIR[1], DIR[0]];
// Dehors : la ruche, le soleil droit au-dessus, la fleur de biais.
const RUCHE: [number, number] = [84, 204], SOLEIL: [number, number] = [84, 40];
const FLEUR: [number, number] = [RUCHE[0] + 118 * DIR[0], RUCHE[1] + 118 * DIR[1]];
// Sur le rayon : le centre de la danse et sa course frétillante.
const RAYON = [198, 16, 346, 228] as const;
const CENTRE: [number, number] = [272, 134], L = 84;
const sur = (s: number, n = 0): [number, number] => [CENTRE[0] + s * DIR[0] + n * NOR[0], CENTRE[1] + s * DIR[1] + n * NOR[1]];

/** Un arc d'angle, de la verticale jusqu'à la direction, autour de (cx, cy). */
const arc = (P: Pinceau, cx: number, cy: number, R: number) => {
  for (let j = 0; j <= 18; j++) {
    const a = (ALPHA * j) / 18;
    P.point(cx + R * Math.sin(a), cy - R * Math.cos(a), 0.95, "rose", 0.15 + 0.15 * (j / 18));
  }
};
/** Un soleil : un disque et ses rayons. */
const soleil = (P: Pinceau, cx: number, cy: number, R: number) => {
  P.disque(cx, cy, R, { d: 1.15, r: 0.7, c: (x, y) => (dist(x, y, cx, cy) > R - 2.2 ? "orange" : "jaune") });
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    P.ligne(cx + (R + 3) * Math.cos(a), cy + (R + 3) * Math.sin(a), cx + (R + 3 + R * 0.5) * Math.cos(a), cy + (R + 3 + R * 0.5) * Math.sin(a), { pas: 1.4, r: 0.65, c: "orange" });
  }
};

export const dessin: Dessin = (P) => {
  // Le décor : les alvéoles du rayon, à droite.
  const [x0, y0, x1, y1] = RAYON, R = 11, h = R * Math.sqrt(3);
  for (let col = 0; x0 + col * 1.5 * R <= x1 + R; col++)
    for (let row = -1; y0 + row * h <= y1 + h; row++) {
      const cx = x0 + col * 1.5 * R, cy = y0 + row * h + (col % 2 ? h / 2 : 0);
      const hex = poly(6, cx, cy, R);
      hex.forEach((p, k) => {
        const q = hex[(k + 1) % 6];
        for (let u = 0; u < 1; u += 0.25) {
          const [x, y] = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
          if (x >= x0 && x <= x1 && y >= y0 && y <= y1) P.point(x, y, 0.55, "pale");
        }
      });
    }
  // Le soleil.
  P.etape("goutte");
  soleil(P, SOLEIL[0], SOLEIL[1], 12);
  // La ruche : un panier de paille, posé.
  P.etape("goutte");
  const PANIER: [number, number][] = [[-15, 0], [-15, -9], [-11, -17], [-4, -21], [4, -21], [11, -17], [15, -9], [15, 0]].map(([x, y]): [number, number] => [RUCHE[0] + 1.3 * x, RUCHE[1] + 1.3 * y]);
  P.semer((x, y) => dansPoly(x, y, PANIER), [RUCHE[0] - 21, RUCHE[1] - 29, RUCHE[0] + 21, RUCHE[1] + 1], { d: 1.2, r: 0.7, c: (_x, y) => (Math.round((RUCHE[1] - y) / 3.5) % 2 ? "orange" : "jaune") });
  P.disque(RUCHE[0], RUCHE[1] - 4, 2.6, { d: 0.9, r: 0.7, c: "encre" });
  // La fleur, de biais.
  P.etape("goutte");
  for (let k = 0; k < 5; k++) {
    const a = (k * 2 * Math.PI) / 5;
    P.disque(FLEUR[0] + 6 * Math.cos(a), FLEUR[1] + 6 * Math.sin(a), 4.4, { d: 1.1, r: 0.65, c: "violet" });
  }
  P.disque(FLEUR[0], FLEUR[1], 3.2, { d: 0.9, r: 0.7, c: "jaune" });
  // Le vol vers la fleur, et l'angle qu'il fait avec le soleil.
  P.etape("goutte");
  P.ligne(RUCHE[0], RUCHE[1] - 26, SOLEIL[0], SOLEIL[1] + 22, { pas: 4, r: 0.75, c: "gris", t0: 0, t1: 0.2 });
  P.ligne(RUCHE[0] + 26 * DIR[0], RUCHE[1] - 4 + 26 * DIR[1], FLEUR[0] - 13 * DIR[0], FLEUR[1] - 13 * DIR[1], { pas: 4, r: 0.75, c: "encre", t0: 0, t1: 0.2 });
  arc(P, RUCHE[0], RUCHE[1] - 4, 44);
  // Sur le rayon : la verticale tient lieu de soleil, et les deux boucles du retour.
  P.etape("souffle");
  P.ligne(CENTRE[0], CENTRE[1] - 4, CENTRE[0], 44, { pas: 4, r: 0.75, c: "gris", t0: 0, t1: 0.15 });
  soleil(P, CENTRE[0], 30, 6);
  for (const cote of [-1, 1])
    for (let j = 0; j <= 60; j++) {
      const u = j / 60;
      P.point(...sur(L / 2 - L * u, cote * 30 * Math.sin(Math.PI * u)), 0.8, "encre", 0.3 * u);
    }
  // Une pointe au milieu de chaque boucle : le retour se fait vers l'arrière.
  for (const cote of [-1, 1])
    for (const k of [-1, 1]) P.ligne(...sur(-3, cote * 30), ...sur(3, cote * 30 + k * 4.5), { pas: 1, r: 0.8, c: "encre", t0: 0.15, t1: 0.2 });
  // La course frétillante, au même angle de la verticale : c'est elle qui dit la direction.
  P.etape("carillon");
  for (let j = 0; j <= 70; j++) {
    const u = j / 70;
    P.point(...sur(-L / 2 + L * u, 4.5 * Math.sin(u * Math.PI * 12)), 0.95, "rose", 0.25 * u);
  }
  arc(P, CENTRE[0], CENTRE[1], 40);
  // L'abeille, en pleine course : son corps rayé, sa tête vers l'avant, ses ailes.
  const B = sur(12);
  P.semer(
    (x, y) => {
      const [dx, dy] = [x - B[0], y - B[1]];
      const [a, n] = [dx * DIR[0] + dy * DIR[1], dx * NOR[0] + dy * NOR[1]];
      return (a / 13) ** 2 + (n / 7.5) ** 2 <= 1 || (a - 14.5) ** 2 + n ** 2 <= 22;
    },
    [B[0] - 20, B[1] - 20, B[0] + 20, B[1] + 20],
    {
      d: 0.95,
      r: 0.7,
      c: (x, y) => {
        const a = (x - B[0]) * DIR[0] + (y - B[1]) * DIR[1];
        return a > 12 || Math.round(a / 4.4) % 2 ? "encre" : "jaune";
      },
    },
  );
  for (const s of [-1, 1]) P.disque(...sur(8, s * 10.5), 5.4, { d: 1.2, r: 0.55, c: "gris" });
};

// L'abeille frétille : la course et son corps tremblent de côté, vite.
export const vie: Vie = (p, _i, t) => {
  const n = (p.x - CENTRE[0]) * NOR[0] + (p.y - CENTRE[1]) * NOR[1];
  if (p.e !== 6 || Math.abs(n) > 16 || dist(p.x, p.y, CENTRE[0], CENTRE[1]) > L / 2 + 8) return [0, 0, 1, 1];
  const w = 1.4 * Math.sin(t * 22);
  return [w * NOR[0], w * NOR[1], 1, 1];
};
