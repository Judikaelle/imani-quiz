/* 096aecd4-7476-4081-ae0e-66f73b7c46f4 — Quelle expérience de pensée illustre le paradoxe de la superposition quantique avec un animal enfermé dans une boîte ? → Le chat de Schrödinger. Dans la boîte fermée, un seul chat, moitié mort (gris, l'œil en croix) et moitié vivant (l'œil ouvert, qui respire). */
import { aplat, dansPoly, dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "quantiquechat";

// La boîte : la face avant, le dessus et le côté, en perspective.
const AVANT: [number, number][] = [[84, 62], [266, 62], [266, 212], [84, 212]];
const DESSUS: [number, number][] = [[84, 62], [266, 62], [298, 38], [116, 38]];
const COTE: [number, number][] = [[266, 62], [298, 38], [298, 188], [266, 212]];
// Le chat, assis au fond : une tête, deux oreilles, le haut du corps.
const MX = 175, TY = 128, TR = 36;
const OREILLE_G: [number, number][] = [[MX - 34, TY - 14], [MX - 30, TY - 54], [MX - 8, TY - 34]];
const OREILLE_D: [number, number][] = OREILLE_G.map(([x, y]): [number, number] => [2 * MX - x, y]);
const CHAT = (x: number, y: number) =>
  dist(x, y, MX, TY) <= TR || dansPoly(x, y, OREILLE_G) || dansPoly(x, y, OREILLE_D) || (y < 208 && ((x - MX) / 54) ** 2 + ((y - 206) / 46) ** 2 <= 1);
const BORD = (x: number, y: number) => [[2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].some(([a, b]) => !CHAT(x + a, y + b));

// Une moitié du chat : contour serré, dedans clairsemé.
function moitie(P: Pinceau, gauche: boolean, c: Couleur) {
  P.semer((x, y) => CHAT(x, y) && (gauche ? x < MX : x >= MX), gauche ? [MX - 56, 70, MX, 210] : [MX, 70, MX + 56, 210], {
    d: 1.5,
    r: (x, y) => (BORD(x, y) ? 0.8 : 0.6),
    c,
    proba: (x, y) => (BORD(x, y) ? 1 : 0.28),
    t: (_x, y) => (0.25 * (y - 70)) / 140,
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : le sol sous la boîte.
  P.ligne(30, 214, 330, 214, { pas: 3.4, r: 0.6, c: "pale" });
  // La boîte fermée : on voit dedans, pas elle.
  P.etape("souffle");
  P.trace(AVANT, { ferme: true, pas: 2, r: 0.95, c: "orange", t0: 0, t1: 0.3 });
  aplat(P, DESSUS, "orange", { d: 2, r: 0.6, fond: 0.18, bord: 2.5 });
  aplat(P, COTE, "orange", { d: 1.9, r: 0.7, fond: 0.35, bord: 2.5 });
  // La moitié morte : grise, l'œil en croix, les moustaches qui tombent.
  P.etape("goutte");
  moitie(P, true, "gris");
  P.ligne(MX - 22, TY - 9, MX - 12, TY + 1, { pas: 1.3, r: 0.85, c: "encre" });
  P.ligne(MX - 22, TY + 1, MX - 12, TY - 9, { pas: 1.3, r: 0.85, c: "encre" });
  for (const dy of [0, 6]) P.ligne(MX - 12, TY + 16 + dy, MX - 44, TY + 26 + dy * 1.6, { pas: 2.2, r: 0.55, c: "gris" });
  P.texte(MX - 60, 226, "mort", { police: "sans", gras: true, taille: 14, c: "gris" });
  // La moitié vivante : l'œil ouvert, les moustaches dressées.
  P.etape("carillon");
  moitie(P, false, "encre");
  P.disque(MX + 17, TY - 4, 6.5, { d: 0.9, r: 0.7, c: "rose" });
  P.ligne(MX + 17, TY - 9, MX + 17, TY + 1, { pas: 1, r: 0.8, c: "encre" });
  for (const dy of [0, 6]) P.ligne(MX + 12, TY + 14 + dy, MX + 44, TY + 8 + dy * 1.4, { pas: 2.2, r: 0.55, c: "encre" });
  P.texte(MX + 64, 226, "vivant", { police: "sans", gras: true, taille: 14, c: "rose" });
};

// La moitié vivante respire ; la moitié morte ne bouge plus.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 3) return [0, 0, 1, 1];
  const s = 0.03 * Math.sin(t * 2.2);
  return [(p.x - MX) * s, (p.y - 206) * s, 1, 1];
};
