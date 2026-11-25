/* 6c7dd773-69d6-4a1e-97f8-f8f34b974b27 — Quel procédé industriel du début du XXe siècle permet de synthétiser l'ammoniac à partir de diazote et de dihydrogène, révolutionnant la production d'engrais ? → Le procédé Haber-Bosch. Un épi de blé, puis cent personnes : quarante-huit, près de la moitié, s'allument en rose — celles que nourrissent les engrais azotés. */
import { dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "haberbosch";

const X0 = 126, DX = 22.6, Y0 = 36, DY = 20.4;
const GENS: [number, number][] = Array.from({ length: 100 }, (_, k): [number, number] => [X0 + (k % 10) * DX, Y0 + Math.floor(k / 10) * DY]);
// Près de la moitié : 48 sur 100, en partant d'en bas.
const NOURRIS = 48;
const nourrie = (k: number) => k >= 100 - NOURRIS;

/** Une silhouette, debout, les pieds en y + 7. */
function personne(P: Pinceau, x: number, y: number, c: Couleur, t: number) {
  P.disque(x, y - 7, 2.7, { d: 1, r: 0.6, c, t0: t, t1: t + 0.03 });
  const dx = (px: number) => Math.abs(px - x);
  P.semer((px, py) => (py < y + 2 ? dx(px) <= 4.2 - (py < y - 3 ? 0.8 : 0) : dx(px) <= 3.2 && dx(px) >= 0.8), [x - 5, y - 3.5, x + 5, y + 7], {
    d: 1.05,
    r: 0.6,
    c,
    t0: t,
    t1: t + 0.03,
  });
}

// L'épi : une tige, et des grains de part et d'autre.
const EX = 62, EBAS = 214, ETOP = 40;
const GRAINS: [number, number, number][] = Array.from({ length: 16 }, (_, k): [number, number, number] => [EX + (k % 2 ? 7 : -7), ETOP + 12 + Math.floor(k / 2) * 11, k % 2 ? 0.5 : -0.5]);

export const dessin: Dessin = (P) => {
  // Le décor : le sol, sous l'épi.
  P.ligne(30, EBAS + 3, 96, EBAS + 3, { pas: 3.4, r: 0.6, c: "pale" });
  // Le blé, que l'engrais fait pousser.
  P.etape("souffle");
  P.ligne(EX, EBAS, EX, ETOP + 4, { pas: 1.8, r: 0.8, c: "orange", t0: 0, t1: 0.15 });
  GRAINS.forEach(([x, y, a]) => {
    const dedans = (px: number, py: number) => {
      const u = (px - x) * Math.cos(a) + (py - y) * Math.sin(a), v = -(px - x) * Math.sin(a) + (py - y) * Math.cos(a);
      return (u / 4) ** 2 + (v / 7) ** 2 <= 1;
    };
    P.semer(dedans, [x - 7, y - 7, x + 7, y + 7], { d: 1.1, r: 0.65, c: "jaune", proba: (px, py) => (dist(px, py, x, y) > 3 ? 1 : 0.4), t0: 0.15, t1: 0.3 });
  });
  for (const s of [-1, 1]) P.trace([[EX + s * 4, EBAS - 40], [EX + s * 16, EBAS - 62], [EX + s * 20, EBAS - 80]], { pas: 1.8, r: 0.7, c: "orange" });
  // Les cent : la plupart en gris d'un souffle...
  P.etape("souffle");
  GENS.forEach(([x, y], k) => { if (!nourrie(k)) personne(P, x, y, "gris", (0.3 * k) / 100); });
  // ... et près de la moitié, nourrie par les engrais azotés.
  P.etape("carillon");
  GENS.forEach(([x, y], k) => { if (nourrie(k)) personne(P, x, y, "rose", (0.5 * (k - 52)) / NOURRIS); });
};

// L'épi se balance depuis sa tige ; les silhouettes roses s'allument à tour de rôle.
export const vie: Vie = vies.selon(
  [(p) => p.e === 1, vies.balance(EX, EBAS, { ampl: 0.04, v: 1.3 })],
  [(p) => p.c === "rose", vies.tour(GENS.slice(100 - NOURRIS), { v: 6, ampl: 1.4 })],
);
