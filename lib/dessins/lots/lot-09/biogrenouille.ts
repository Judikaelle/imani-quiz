/* 44d0fd6e-a2e8-4eb0-9356-f80057c4d1c4 — Combien de cavités possède le cœur d'un amphibien comme la grenouille ? → 3 (deux oreillettes, un ventricule). Un cœur en trois cavités, une par une : l'oreillette du sang pauvre en oxygène (bleu), celle du sang oxygéné (rouge), puis un seul ventricule, sans cloison, où les deux sangs se mêlent. */
import { forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "biogrenouille";
const CX = 180, CY = 104, K = 74;
const dansCoeur = (x: number, y: number) => {
  const nx = (x - CX) / K, ny = -(y - CY) / K;
  return (nx * nx + ny * ny - 1) ** 3 - nx * nx * ny ** 3 <= 0;
};
const BOITE = [CX - 1.2 * K, CY - 1.05 * K, CX + 1.2 * K, CY + 1.05 * K] as const;
// Le plancher des oreillettes, et la cloison qui les sépare — seulement elles.
const VALVES = CY - 6;
const oreillette = (gauche: boolean) => (x: number, y: number) => dansCoeur(x, y) && y < VALVES - 3 && (gauche ? x < CX - 3 : x > CX + 3);
const ventricule = (x: number, y: number) => dansCoeur(x, y) && y > VALVES + 3;
// Dans le ventricule, le rouge gagne de gauche à droite : le mélange se fait au milieu.
const melange = (x: number) => Math.max(0, Math.min(1, (x - (CX - 50)) / 100));

export const dessin: Dessin = (P) => {
  // Le décor : l'ombre du cœur.
  P.semer(dansCoeur, BOITE, { d: 3, r: 0.5, c: "pale", proba: () => 0.4 });
  // Deux oreillettes : le sang qui revient du corps, puis celui qui revient des poumons.
  P.etape("goutte");
  forme(P, oreillette(true), BOITE, "bleu", { d: 1.6, fond: 0.3 });
  P.etape("goutte");
  forme(P, oreillette(false), BOITE, "rouge", { d: 1.6, fond: 0.3 });
  // Un seul ventricule, non cloisonné : les deux sangs s'y mêlent.
  P.etape("carillon");
  forme(P, ventricule, BOITE, "bleu", { d: 1.6, fond: 0.32, c: (x) => (P.rng() < melange(x) ? "rouge" : "bleu") });
  P.texte(CX, 222, "3 cavités", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Il bat : les oreillettes se serrent d'abord, le ventricule juste après.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "pale") return [0, 0, 1, 1];
  const phase = p.y < VALVES ? 0 : 0.35;
  const s = 0.045 * Math.max(0, Math.sin(t * 5 - phase)) ** 6;
  return [-(p.x - CX) * s, -(p.y - (p.y < VALVES ? CY - 40 : CY + 20)) * s, 1, 1];
};
