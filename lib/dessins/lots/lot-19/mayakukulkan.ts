/* 0f19b5a9-3c83-447e-9fa2-38c5fd102733 — Quelle cité sacrée maya, aujourd'hui célèbre site archéologique du Yucatán, est associée à un spectacle d'ombre représentant le dieu-serpent Kukulkan lors des équinoxes ? → Chichén Itzá. La pyramide à gradins et son escalier ; le soleil d'équinoxe, et sur la rampe de l'escalier le corps d'un serpent qui descend jusqu'à sa tête de pierre, au pied. */
import { aplat, boite, dansPoly, forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mayakukulkan";

// La pyramide : des gradins qui rétrécissent, du sol (y 210) à la plate-forme (y 80).
const GX = 160, SOL = 210, SOMMET = 80, N = 9;
const H = (SOL - SOMMET) / N;
const largeur = (k: number) => 138 - (k * 92) / (N - 1);
// L'escalier, au milieu, un peu plus large en bas ; sa rampe de droite porte le serpent.
const demiEscalier = (y: number) => 17 + (5 * (y - SOMMET)) / (SOL - SOMMET);
const rampe = (y: number) => GX + demiEscalier(y) + 3.5;
const SX = 318, SY = 46;
const TETE: [number, number] = [rampe(SOL) + 6, SOL - 8];

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(14, SOL + 2, 346, SOL + 2, { pas: 3.4, r: 0.6, c: "pale" });
  // Les gradins, du bas vers le haut ; la face de gauche, à l'ombre, en grains plus gros.
  P.etape("souffle");
  for (let k = 0; k < N; k++) {
    const [yb, yh, w] = [SOL - k * H, SOL - (k + 1) * H, largeur(k)];
    const trap: [number, number][] = [[GX - w, yb], [GX + w, yb], [GX + w - 3, yh + 0.6], [GX - w + 3, yh + 0.6]];
    // L'escalier coupe les gradins : on ne sème pas dedans.
    forme(P, (x, y) => dansPoly(x, y, trap) && Math.abs(x - GX) > demiEscalier(y) + 0.5, boite(trap), "encre", {
      d: 1.6,
      r: (x) => (x < GX ? 0.78 : 0.6),
      fond: 0.12,
      e: 1.6,
      t0: 0.04 * k,
      t1: 0.04 * k + 0.08,
    });
  }
  // L'escalier, marche après marche, et le temple au sommet.
  P.etape("goutte");
  for (let y = SOMMET + 2; y <= SOL - 1; y += 4) {
    const d = demiEscalier(y);
    P.ligne(GX - d, y, GX + d, y, { pas: 2.2, r: 0.55, c: "gris", t0: (0.25 * (y - SOMMET)) / (SOL - SOMMET) });
  }
  for (const s of [-1, 1]) P.ligne(GX + s * 17, SOMMET, GX + s * 22, SOL, { pas: 1.8, r: 0.8, c: "encre" });
  aplat(P, [[GX - 30, SOMMET], [GX + 30, SOMMET], [GX + 27, SOMMET - 26], [GX - 27, SOMMET - 26]], "encre", { d: 1.5, r: 0.7, fond: 0.2, bord: 1.4 });
  P.ligne(GX - 32, SOMMET - 27, GX + 32, SOMMET - 27, { pas: 1.6, r: 0.8, c: "encre" });
  P.semer(() => true, [GX - 7, SOMMET - 16, GX + 7, SOMMET - 1], { d: 1.1, r: 0.75, c: "encre" });
  // Le soleil d'équinoxe.
  P.etape("goutte");
  P.disque(SX, SY, 15, { d: 1.3, r: 0.7, c: (x, y) => (Math.hypot(x - SX, y - SY) > 11 ? "orange" : "jaune") });
  P.texte(SX, SY + 30, "équinoxe", { police: "sans", gras: true, taille: 14, c: "orange" });
  // Le serpent de lumière descend la rampe, jusqu'à sa tête sculptée au pied.
  P.etape("carillon");
  const corps = Array.from({ length: 60 }, (_, k): [number, number] => {
    const y = SOMMET + 4 + ((SOL - 12 - SOMMET - 4) * k) / 59;
    return [rampe(y) + 3.2 * Math.sin((y - SOMMET) * 0.16), y];
  });
  corps.forEach(([x, y], k) => {
    const e = 1.6 + (2 * k) / 59;
    P.semer((px, py) => Math.hypot(px - x, py - y) <= e, [x - e, y - e, x + e, y + e], { d: 0.85, r: 0.62, c: "rose", t0: (0.3 * k) / 59, t1: (0.3 * k) / 59 + 0.02 });
  });
  const [hx, hy] = TETE;
  // La tête : une gueule ouverte, tournée vers l'extérieur.
  const tete: [number, number][] = [[-4, -9], [9, -10], [20, -5], [22, -1], [11, 0], [21, 4], [19, 8], [-4, 9]].map(([a, b]): [number, number] => [hx + a, hy + b]);
  aplat(P, tete, "rose", { d: 0.95, r: 0.72, fond: 0.5, bord: 1.6, t0: 0.32, t1: 0.36 });
  P.disque(hx + 9, hy - 5, 1.6, { d: 0.7, r: 0.6, c: "encre", t0: 0.36, t1: 0.37 });
};

// Le serpent ondule en descendant la rampe ; sa tête suit le bas du corps. Le soleil rayonne doucement.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose" || (p.e === 4 && p.c === "encre" && p.y > SOL - 20), (p, _i, t) => [1.4 * Math.sin((Math.min(p.y, TETE[1] - 10) - SOMMET) * 0.16 - t * 2.4), 0, 1, 1]],
  [(p) => p.e === 3, vies.respire(SX, SY, { ampl: 0.06, v: 1.3 })],
);
