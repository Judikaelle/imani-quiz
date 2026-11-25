/* 71e95c24-abf8-43b4-8a37-3ffd6d967eb7 — Combien de cavités compte le cœur des crocodiliens ? → 4, comme les oiseaux et les mammifères. Un cœur en quatre cavités, une par une : deux oreillettes, puis deux ventricules complètement séparés par leur cloison. */
import { forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "crococoeur";
const CX = 180, CY = 114, K = 72;
const dansCoeur = (x: number, y: number) => {
  const nx = (x - CX) / K, ny = -(y - CY) / K;
  return (nx * nx + ny * ny - 1) ** 3 - nx * nx * ny ** 3 <= 0;
};
const BOITE = [CX - 1.2 * K, CY - 1.3 * K, CX + 1.2 * K, CY + 1.05 * K] as const;
// Le plancher des oreillettes, et la cloison qui coupe le cœur de haut en bas.
const VALVES = CY - 6;
const cavite = (haut: boolean, gauche: boolean) => (x: number, y: number) =>
  dansCoeur(x, y) && (haut ? y < VALVES - 3 : y > VALVES + 3) && (gauche ? x < CX - 3.5 : x > CX + 3.5);
export const dessin: Dessin = (P) => {
  // Le décor : l'ombre du cœur.
  P.semer(dansCoeur, BOITE, { d: 3, r: 0.5, c: "pale", proba: () => 0.4 });
  // Deux oreillettes : le sang qui revient du corps, puis celui qui revient des poumons.
  P.etape("goutte");
  forme(P, cavite(true, true), BOITE, "bleu", { d: 1.6, fond: 0.3 });
  P.etape("goutte");
  forme(P, cavite(true, false), BOITE, "rouge", { d: 1.6, fond: 0.3 });
  // Deux ventricules, et la cloison complète qui les sépare.
  P.etape("goutte");
  forme(P, cavite(false, true), BOITE, "bleu", { d: 1.6, fond: 0.3 });
  P.etape("carillon");
  forme(P, cavite(false, false), BOITE, "rouge", { d: 1.6, fond: 0.3 });
  P.ligne(CX, VALVES + 4, CX, CY + K - 4, { pas: 1.8, r: 1, c: "encre" });
  P.texte(CX, 222, "4 cavités", { police: "sans", gras: true, taille: 16, c: "rose" });
};
// Il bat : les oreillettes se serrent d'abord, les ventricules juste après.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "pale") return [0, 0, 1, 1];
  const phase = p.y < VALVES ? 0 : 0.35;
  const s = 0.045 * Math.max(0, Math.sin(t * 5 - phase)) ** 6;
  return [-(p.x - CX) * s, -(p.y - (p.y < VALVES ? CY - 40 : CY + 20)) * s, 1, 1];
};
