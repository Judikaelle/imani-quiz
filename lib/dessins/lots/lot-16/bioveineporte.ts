/* 77a79e10-8174-4485-974e-00a6fca6675e — Qu'a de particulier la veine porte hépatique par rapport à la plupart des veines du corps ? → Elle relie deux réseaux de capillaires, ceux de l'intestin puis ceux du foie. Un réseau de fins vaisseaux autour de l'intestin se rassemble en une seule veine, qui monte au foie et s'y ramifie de nouveau en un second réseau, rose. */
import { dansPoly, distSeg, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "bioveineporte";

type Chemin = [number, number][];
// Le foie : un grand lobe arrondi à gauche du dessin, qui s'effile en pointe vers la droite.
const FOIE: Chemin = [[66, 78], [74, 54], [96, 38], [136, 30], [190, 31], [240, 38], [278, 50], [292, 60], [276, 68], [240, 80], [200, 94], [160, 106], [124, 114], [96, 112], [76, 100]];
const dansFoie = (x: number, y: number) => dansPoly(x, y, FOIE);
// L'intestin : un tube qui serpente en trois boucles.
const INTESTIN: Chemin = [[118, 168], [244, 168], [252, 176], [244, 184], [126, 184], [118, 192], [126, 200], [244, 200], [252, 208], [244, 216], [118, 216]];
const dIntestin = (x: number, y: number) => Math.min(...INTESTIN.slice(1).map((b, k) => distSeg(x, y, INTESTIN[k], b)));
// La veine porte : du milieu de l'intestin jusqu'à la porte du foie.
const BAS: [number, number] = [184, 150], HAUT: [number, number] = [168, 100];

/** Un arbre de vaisseaux qui part de (x, y) dans la direction a, et se divise `n` fois. */
function arbre(P: Pinceau, x: number, y: number, a: number, long: number, n: number, c: Couleur, r: number, dt: number) {
  const x2 = x + long * Math.cos(a), y2 = y + long * Math.sin(a);
  P.ligne(x, y, x2, y2, { pas: 1.3, r, c, t0: dt, t1: dt + 0.06 });
  if (n === 0) return;
  for (const s of [-1, 1]) arbre(P, x2, y2, a + s * (0.42 + 0.25 * P.rng()), long * (0.68 + 0.12 * P.rng()), n - 1, c, Math.max(0.5, r - 0.12), dt + 0.06);
}

export const dessin: Dessin = (P) => {
  // Le foie.
  P.etape("souffle");
  forme(P, dansFoie, [64, 28, 294, 116], "encre", { d: 1.6, fond: 0.07, r: 0.7 });
  P.texte(300, 88, "foie", { police: "sans", gras: true, taille: 16, c: "rose" });
  // L'intestin.
  P.etape("souffle");
  forme(P, (x, y) => dIntestin(x, y) <= 5, [110, 160, 260, 224], "encre", { d: 1.4, fond: 0.12, r: 0.65, e: 1.8 });
  P.texte(292, 192, "intestin", { police: "sans", gras: true, taille: 14, c: "bleu" });
  // Le premier réseau : les capillaires de l'intestin, qui se rassemblent vers la veine.
  P.etape("goutte");
  for (const a of [Math.PI / 2 - 1.05, Math.PI / 2 - 0.35, Math.PI / 2 + 0.35, Math.PI / 2 + 1.05]) arbre(P, BAS[0], BAS[1], a, 13, 3, "bleu", 0.85, 0);
  // La veine porte, une seule, qui monte.
  P.etape("goutte");
  P.semer((x, y) => distSeg(x, y, BAS, HAUT) <= 3.6, [HAUT[0] - 4, HAUT[1], BAS[0] + 4, BAS[1]], {
    d: 1,
    r: 0.8,
    c: "bleu",
    t: (_x, y) => (0.3 * (BAS[1] - y)) / (BAS[1] - HAUT[1]),
  });
  // Le second réseau : elle se ramifie de nouveau, dans le foie.
  P.etape("carillon");
  for (const a of [-Math.PI / 2 - 1.15, -Math.PI / 2 - 0.4, -Math.PI / 2 + 0.4, -Math.PI / 2 + 1.15]) arbre(P, HAUT[0], HAUT[1], a, 12, 3, "rose", 0.85, 0);
};

// Le sang file de bas en haut : des capillaires de l'intestin, par la veine, jusqu'à ceux du foie.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "bleu" && p.c !== "rose") return [0, 0, 1, 1];
  const u = 230 - p.y - (((t * 60) % 230) - 20);
  return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 140), 1];
};
