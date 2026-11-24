/* eb74086f-1276-4056-9486-118d8068a70a — Avec une densité d'environ 18 700 habitants au km² sur seulement 2,08 km², quel micro-État est le pays le plus densément peuplé du monde ? → Monaco. Une mince bande de côte, un morceau gagné sur la mer (Fontvieille), et 389 points serrés dedans — un pour cent habitants, 38 900. */
import { aplat, dansPoly, distBord, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geomonaco";
// Schématique : l'ouest à gauche, la mer en bas.
const TERRE = [[36, 122], [56, 110], [84, 106], [110, 96], [140, 94], [170, 88], [200, 84], [232, 76], [262, 72], [292, 64], [318, 60], [334, 64], [336, 78], [318, 86], [296, 94], [270, 100], [246, 106], [226, 110], [214, 110], [204, 102], [192, 103], [184, 112], [176, 122], [162, 134], [148, 140], [134, 138], [122, 130], [112, 130], [64, 130], [48, 130], [36, 128]];
// Fontvieille, gagné sur la mer, au pied du Rocher.
const FONTVIEILLE = [[64, 130], [112, 130], [116, 160], [70, 164], [60, 150]];
// Les collines de France, derrière.
const collines = (x: number) => 64 - 0.13 * (x - 30) + 7 * Math.sin(x * 0.045) + 3 * Math.sin(x * 0.13);
const HABITANTS = 389; // 38 900, un point pour cent
const mer = (x: number, k: number) => 152 - 0.15 * (x - 40) + 14 * k;
export const dessin: Dessin = (P) => {
  // Le décor : la mer sous la côte, les collines derrière.
  for (let k = 0; k < 3; k++)
    for (let x = 30; x <= 340; x += 2.8) {
      const y = mer(x, k) + 1.6 * Math.sin(x * 0.14 + k);
      if (dansPoly(x, y, FONTVIEILLE) || distBord(x, y, FONTVIEILLE) < 7 || dansPoly(x, y, TERRE) || distBord(x, y, TERRE) < 7) continue;
      P.point(x, y, 0.65, "bleu");
    }
  for (let x = 30; x <= 340; x += 3) P.point(x, collines(x), 0.6, "pale");
  // Le pays : une bande de côte.
  P.etape("souffle");
  P.trace(TERRE as [number, number][], { ferme: true, pas: 1.8, r: 0.8, c: "encre", t0: 0, t1: 0.3 });
  P.texte(266, 212, "2,08 km²", { police: "sans", gras: true, taille: 15, c: "gris" });
  // Fontvieille, gagné sur la mer.
  P.etape("goutte");
  aplat(P, FONTVIEILLE, "bleu", { d: 1.6, r: 0.6, fond: 0.12, bord: 1.8 });
  // Les habitants, serrés : un point pour cent.
  P.etape("carillon");
  const places: [number, number][] = [];
  for (let y = 56; y < 168; y += 4.2)
    for (let x = 40; x < 334; x += 4.2) {
      const px = x + (P.rng() - 0.5) * 1.6, py = y + (P.rng() - 0.5) * 1.6;
      const dedans = (dansPoly(px, py, TERRE) && distBord(px, py, TERRE) > 2.6) || (dansPoly(px, py, FONTVIEILLE) && distBord(px, py, FONTVIEILLE) > 2.6);
      if (dedans) places.push([px, py]);
    }
  for (let k = places.length - 1; k > 0; k--) {
    const j = Math.floor(P.rng() * (k + 1));
    [places[k], places[j]] = [places[j], places[k]];
  }
  if (places.length < HABITANTS) throw new Error(`geomonaco : ${places.length} places pour ${HABITANTS} habitants`);
  places.slice(0, HABITANTS).forEach(([x, y]) => P.point(x, y, 1.25, "rose", (0.45 * (x - 40)) / 300));
  P.texte(266, 186, "38 900 hab.", { police: "sans", gras: true, taille: 19, c: "rose" });
};
// La mer ondule le long de la côte ; une onde passe dans la foule.
export const vie: Vie = vies.selon(
  [(p) => p.e === 0, (p, _i, t) => [1.6 * Math.sin(t * 1.1 + p.y * 0.2), 0, 1, 1]],
  [(p) => p.c === "rose", vies.vague({ v: 70, ampl: 0.6, large: 200 })],
);
