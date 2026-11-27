/* 2f407004-7741-4763-8f58-5e78e7066a0a — Quelle capitale européenne, traversée par le Danube, est née en 1873 de la fusion de trois villes, dont deux lui ont donné leur nom ? → Budapest. Le Danube coule du nord au sud ; Óbuda et Buda sur la rive ouest, Pest sur la rive est ; un seul contour les réunit, et seuls Buda et Pest prennent un nom. */
import { forme, nuage, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "budapestfusion";
// Le Danube, du nord (en haut) au sud : son milieu et sa demi-largeur.
const FLEUVE = (y: number) => 180 + 12 * Math.sin((y - 20) * 0.018);
const DEMI = 10;
// Les trois villes : Óbuda au nord de Buda, rive ouest ; Pest en face, rive est.
const OBUDA: [number, number] = [116, 62], BUDA: [number, number] = [112, 146], PEST: [number, number] = [252, 132];
// Le contour de la ville réunie, lissé (Chaikin) depuis un polygone grossier.
const lisse = (pts: [number, number][], n: number): [number, number][] => {
  let q = pts;
  for (let k = 0; k < n; k++)
    q = q.flatMap((a, i): [number, number][] => {
      const b = q[(i + 1) % q.length];
      return [[0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]];
    });
  return q;
};
const VILLE = lisse([[70, 22], [168, 18], [300, 70], [322, 172], [250, 214], [72, 204], [50, 110]], 3);
export const dessin: Dessin = (P) => {
  // Le décor : les deux rives.
  for (const s of [-1, 1]) for (let y = 8; y <= 232; y += 3.2) P.point(FLEUVE(y) + s * (DEMI + 3), y, 0.55, "pale");
  // Le Danube, qui descend du nord.
  P.etape("souffle");
  forme(P, (x, y) => Math.abs(x - FLEUVE(y)) <= DEMI && y >= 8 && y <= 232, [160, 8, 200, 232], "bleu", { d: 1.5, r: 0.7, fond: 0.35, t: (_x, y) => (0.35 * (y - 8)) / 224 });
  // Les trois villes, une à une : Óbuda, Buda, Pest.
  P.etape("goutte");
  nuage(P, OBUDA, "gris", 30);
  P.etape("goutte");
  nuage(P, BUDA, "encre", 34);
  P.etape("goutte");
  nuage(P, PEST, "encre", 40);
  // 1873 : un seul contour, et un nom qui ne garde que deux villes.
  P.etape("carillon");
  P.trace(VILLE, { ferme: true, pas: 2.4, r: 0.95, c: "rose", t0: 0, t1: 0.3 });
  P.texte(BUDA[0], BUDA[1] + 48, "Buda", { police: "sans", gras: true, taille: 20, c: "rose" });
  P.texte(PEST[0], BUDA[1] + 48, "Pest", { police: "sans", gras: true, taille: 20, c: "rose" });
};
// Le Danube coule vers le sud ; une lueur fait le tour de la ville réunie.
export const vie: Vie = vies.selon(
  [(p) => p.c === "bleu", vies.vague({ axe: "y", v: 60, long: 240, ampl: 0.8, large: 220 })],
  [(p) => p.c === "rose", vies.lueur(186, 118, { v: 0.2, ampl: 0.8 })],
);
