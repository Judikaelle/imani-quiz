/* d3ee4497-3d60-4ce6-a4dc-390839724f4a — Comment appelle-t-on l'explosion d'une étoile massive en fin de vie ? → Une supernova. Une galaxie spirale et, au bord, une étoile qui explose jusqu'à briller autant que toute la galaxie, en semant sa matière autour d'elle. */
import { dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "astrosupernova";

const GX = 128, GY = 134, APLAT = 0.58;
const SX = 286, SY = 70;

export const dessin: Dessin = (P) => {
  // La galaxie : un bulbe, puis deux bras.
  P.etape("souffle");
  P.disque(GX, GY, 16, { d: 1.2, r: (x, y) => 1 - (0.5 * dist(x, y, GX, GY)) / 16, c: () => (P.rng() < 0.35 ? "jaune" : "violet"), t: (x, y) => (0.2 * dist(x, y, GX, GY)) / 16 });
  [0, Math.PI].forEach((phase) => {
    P.etape("souffle");
    for (let j = 0; j < 460; j++) {
      const u = j / 460, a = phase + u * 2.3 * Math.PI, r = 16 + u * 84, e = (P.rng() - 0.5) * (6 + 14 * u);
      P.point(GX + (r + e) * Math.cos(a), GY + APLAT * (r + e) * Math.sin(a), 0.45 + 0.5 * P.rng(), P.rng() < 0.2 ? "indigo" : "violet", 0.5 * u);
    }
  });
  // Une étoile massive, au bord.
  P.etape("goutte");
  P.bille(SX, SY, 2.6, "jaune", 0);
  // Elle explose : sa matière part dans l'espace.
  P.etape("tonnerre");
  for (let j = 0; j < 90; j++) {
    const a = P.rng() * 2 * Math.PI, r = 30 + P.rng() * 22;
    P.point(SX + r * Math.cos(a), SY + r * Math.sin(a), 0.5 + 0.5 * P.rng(), P.rng() < 0.5 ? "orange" : "rouge", 0.2 * P.rng());
  }
  // La réponse : elle brille autant que la galaxie entière.
  P.etape("carillon");
  P.disque(SX, SY, 15, { d: 1, r: (x, y) => 1.05 - (0.5 * dist(x, y, SX, SY)) / 15, c: (x, y) => (dist(x, y, SX, SY) < 9 ? "jaune" : "orange"), t: (x, y) => (0.15 * dist(x, y, SX, SY)) / 15 });
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4, L = k % 2 ? 14 : 24;
    P.ligne(SX + 17 * Math.cos(a), SY + 17 * Math.sin(a), SX + (17 + L) * Math.cos(a), SY + (17 + L) * Math.sin(a), { pas: 2.2, r: 0.8, c: "orange", t0: 0.1, t1: 0.25 });
  }
  P.texte(SX, 140, "supernova", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// La galaxie tourne lentement ; l'étoile qui explose pulse, et sa matière s'éloigne.
export const vie: Vie = vies.selon(
  [(p) => p.e >= 1 && p.e <= 3, (p, _i, t) => {
    const dx = p.x - GX, dy = (p.y - GY) / APLAT, a = t * 0.05;
    return [dx * Math.cos(a) - dy * Math.sin(a) - dx, (dx * Math.sin(a) + dy * Math.cos(a) - dy) * APLAT, 1, 1];
  }],
  [(p) => p.e === 5, (p, _i, t) => {
    const s = 0.1 * (0.5 - 0.5 * Math.cos(t * 1.3));
    return [(p.x - SX) * s, (p.y - SY) * s, 1, 1];
  }],
  [(p) => p.e === 6, vies.respire(SX, SY, { ampl: 0.06, v: 3 })],
);
