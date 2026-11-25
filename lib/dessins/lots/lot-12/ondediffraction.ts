/* 0ac06415-c454-443e-a65d-c8444883ec3e — Comment appelle-t-on le phénomène par lequel une onde change de direction en contournant un obstacle ou en passant par une ouverture de petite taille ? → La diffraction. Des fronts d'onde droits arrivent sur un mur percé d'une fente plus étroite que leur écart ; derrière elle, ils repartent en demi-cercles qui s'ouvrent dans toutes les directions. */
import { forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "ondediffraction";

// Le mur, et sa fente : plus étroite que la longueur d'onde.
const MUR = 150, EP = 5, FY = 120, DEMI = 7;
const LAMBDA = 22;
// Les fronts droits, avant le mur ; les fronts ronds, après.
const FRONTS = Array.from({ length: 5 }, (_, k) => MUR - 14 - k * LAMBDA).reverse();
const RAYONS = Array.from({ length: 7 }, (_, k) => 16 + k * LAMBDA);
const CX = MUR + EP;

export const dessin: Dessin = (P) => {
  // Le mur, percé d'une fente.
  P.etape("souffle");
  forme(P, (x, y) => x >= MUR - EP && x <= MUR + EP && y >= 18 && y <= 222 && Math.abs(y - FY) > DEMI, [MUR - EP, 18, MUR + EP, 222], "encre", { d: 1.3, fond: 0.45, e: 1.6 });
  // L'onde arrive, en fronts droits, un par un.
  FRONTS.forEach((x) => {
    P.etape("tic");
    P.ligne(x, 34, x, 206, { pas: 3.2, r: 0.95, c: "bleu", t0: 0, t1: 0.12 });
  });
  // Derrière la fente, elle repart en demi-cercles : elle contourne les bords.
  RAYONS.forEach((R, k) => {
    P.etape(k === RAYONS.length - 1 ? "carillon" : "tic");
    const n = Math.round((Math.PI * R) / 3.2);
    for (let j = 0; j <= n; j++) {
      const a = -Math.PI / 2 + (Math.PI * j) / n;
      const x = CX + R * Math.cos(a), y = FY + R * Math.sin(a);
      if (y < 16 || y > 224 || x > 344) continue;
      P.point(x, y, 1.05 - 0.035 * k, "rose", 0.12 * Math.abs(j / n - 0.5));
    }
  });
};

// L'onde avance : un renflement court le long des fronts droits, passe la fente et s'élargit en cercles.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "encre") return [0, 0, 1, 1];
  const s = p.c === "bleu" ? p.x : CX + Math.hypot(p.x - CX, p.y - FY);
  const front = ((t * 70) % 320) + 30;
  return [0, 0, 1 + 0.75 * Math.exp(-((s - front) ** 2) / 90), 1];
};
