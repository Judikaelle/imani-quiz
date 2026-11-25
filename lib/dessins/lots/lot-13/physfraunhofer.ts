/* 8bc01a2b-1943-4434-9862-902bdf7454eb — Que sont les raies de Fraunhofer, que l'opticien bavarois observe dans le spectre de la lumière solaire en 1814 ? → Des raies sombres d'absorption révélant la composition chimique de l'atmosphère solaire. La lumière du Soleil, passée au prisme, s'étale du violet au rouge ; puis des raies noires s'y creusent une à une, aux places des grandes raies du spectre solaire. */
import { aplat, dist, rect, sphere, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur } from "@/lib/dessins/planche";
export const nom = "physfraunhofer";

const SX = 50, SY = 120, SR = 30;
// Le ruban du spectre, de 390 à 700 nm.
const RX0 = 158, RX1 = 340, RY0 = 64, RY1 = 176;
const xDe = (nm: number) => RX0 + ((nm - 390) / (700 - 390)) * (RX1 - RX0);
const couleurDe = (x: number): Couleur => {
  const nm = 390 + ((x - RX0) / (RX1 - RX0)) * 310;
  return nm < 425 ? "violet" : nm < 455 ? "indigo" : nm < 495 ? "bleu" : nm < 565 ? "vert" : nm < 590 ? "jaune" : nm < 625 ? "orange" : "rouge";
};
// Les grandes raies sombres du spectre solaire (H, G, F, b, E, D, C), en nm, et leur largeur.
const RAIES: [number, number][] = [[397, 2.6], [431, 1.6], [486, 2], [517, 1.6], [527, 1.4], [589, 2.8], [656, 2.2]];
const PRISME: [number, number][] = [[102, 150], [120, 92], [138, 150]];

export const dessin: Dessin = (P) => {
  // Le décor : le rayon de lumière blanche, du Soleil au prisme.
  P.ligne(SX + SR + 4, SY, 110, SY, { pas: 2.6, r: 0.7, c: "pale" });
  // Le Soleil.
  P.etape("souffle");
  sphere(P, SX, SY, SR, "jaune", "orange");
  P.cercle(SX, SY, SR, { pas: 1.6, r: 0.7, c: "orange" });
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6 + Math.PI / 12;
    P.ligne(SX + (SR + 5) * Math.cos(a), SY + (SR + 5) * Math.sin(a), SX + (SR + 12) * Math.cos(a), SY + (SR + 12) * Math.sin(a), { pas: 1.8, r: 0.75, c: "orange" });
  }
  // Le prisme, et la lumière qui s'ouvre en éventail.
  P.etape("goutte");
  P.trace(PRISME, { ferme: true, pas: 1.8, r: 0.8, c: "encre" });
  for (const y of [RY0 + 4, RY1 - 4]) P.ligne(128, SY, RX0 - 4, y, { pas: 2.6, r: 0.6, c: "gris" });
  // Le spectre, du violet au rouge.
  P.etape("souffle");
  aplat(P, rect(RX0, RY0, RX1, RY1), (x) => couleurDe(x), { d: 1.5, r: 0.8, fond: 0.75, bord: 3, t: (x) => (0.4 * (x - RX0)) / (RX1 - RX0) });
  // Les raies sombres, une à une.
  RAIES.forEach(([nm, l], k) => {
    P.etape(k === RAIES.length - 1 ? "carillon" : "tic");
    const x = xDe(nm);
    P.semer(() => true, [x - l / 2, RY0 - 3, x + l / 2, RY1 + 3], { d: 0.9, r: 0.75, c: "encre", t: (_x, y) => (0.15 * (y - RY0)) / (RY1 - RY0) });
  });
};

// Le Soleil rayonne ; les raies se creusent tour à tour.
export const vie: Vie = vies.selon(
  [(p) => dist(p.x, p.y, SX, SY) <= SR + 13, vies.lueur(SX, SY, { v: 0.2, ampl: 0.5 })],
  [(p) => p.c === "encre" && p.x > RX0, vies.tour(RAIES.map(([nm]) => [xDe(nm), (RY0 + RY1) / 2]), { v: 2.2, ampl: 1.5 })],
);
