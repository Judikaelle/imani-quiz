/* 7c10ebc9-abc2-495e-9a90-eceee983d54d — Quel lac, le plus profond du monde avec plus de 1 600 mètres, contient à lui seul environ 20 % de l'eau douce non gelée de la Terre ? → Le lac Baïkal. Le croissant du Baïkal, puis cent gouttes — l'eau douce liquide de la Terre — dont vingt se remplissent de bleu, une à une : 20 %. */
import { forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "baikaleau";
// Le lac : un long croissant, du sud-ouest au nord-est, creux vers le nord-ouest.
const AXE: [number, number][] = [[34, 198], [66, 194], [100, 180], [126, 152], [146, 116], [160, 78], [168, 40]];
const LARGE = [3, 7, 9, 10, 9, 8, 3];
function dansLac(x: number, y: number): boolean {
  for (let k = 0; k < AXE.length - 1; k++) {
    const [ax, ay] = AXE[k], [bx, by] = AXE[k + 1];
    const dx = bx - ax, dy = by - ay;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    const w = LARGE[k] + (LARGE[k + 1] - LARGE[k]) * u;
    if (Math.hypot(x - ax - u * dx, y - ay - u * dy) < w) return true;
  }
  return false;
}
// Cent gouttes, dix rangs de dix ; les deux rangs du bas sont le Baïkal.
const GX = 208, GY = 48, EX = 13, EY = 15;
const GOUTTES: [number, number][] = Array.from({ length: 100 }, (_, k) => [GX + (k % 10) * EX, GY + Math.floor(k / 10) * EY]);
function goutte(P: Pinceau, x: number, y: number, c: Couleur) {
  P.semer((px, py) => Math.hypot(px - x, py - y - 1.5) < 4 || (py < y - 1 && py > y - 7.5 && Math.abs(px - x) < (py - (y - 7.5)) * 0.62), [x - 4, y - 8, x + 4, y + 6], {
    d: 0.95,
    r: 0.55,
    c,
  });
}
export const dessin: Dessin = (P) => {
  // Le lac Baïkal.
  P.etape("souffle");
  forme(P, dansLac, [20, 26, 182, 212], "bleu", { d: 1.2, fond: 0.35, e: 1.6 });
  P.texte(52, 92, "Baïkal", { police: "sans", gras: true, taille: 15, c: "bleu" });
  // Toute l'eau douce liquide de la Terre : cent gouttes.
  P.etape("souffle");
  GOUTTES.slice(0, 80).forEach(([x, y]) => goutte(P, x, y, "pale"));
  // Le Baïkal en tient vingt, une à une.
  GOUTTES.slice(80).forEach(([x, y], k) => {
    P.etape(k === 19 ? "carillon" : "tic");
    goutte(P, x, y, "bleu");
    if (k === 19) P.texte(GX + 4.5 * EX, 222, "20 %", { police: "sans", gras: true, taille: 18, c: "rose" });
  });
};
// Une lueur passe sur l'eau du lac et sur ses vingt gouttes, comme un reflet.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "bleu") return [0, 0, 1, 1];
  const u = p.y - (220 - ((t * 60) % 240));
  return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 300), 1];
};
