/* 1a59bd85-cc04-46b5-827b-a7206a8f34b6 — Le 14 septembre 2015, LIGO détecte pour la première fois des ondes gravitationnelles, provenant de quel type d'événement cosmique ? → La fusion de deux trous noirs. Un point par masse solaire : deux trous noirs de 36 et 29 points tournent l'un autour de l'autre et fusionnent en un seul de 62 ; les 3 qui manquent partent en ondes. */
import { proche, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "ondesligo";

const ECART = 3.9;
const TROUS = [
  { x: 78, y: 74, n: 36 },
  { x: 78, y: 168, n: 29 },
  { x: 236, y: 121, n: 62 },
] as const;
const CENTRES = TROUS.map((k) => [k.x, k.y]);
const FINAL = TROUS[2];
// Les trois masses solaires parties en ondes, chacune sur sa vague.
const ONDES = [46, 60, 74];
const PARTIES = [-0.5, 0, 0.5].map((a, k) => [FINAL.x + ONDES[k] * Math.cos(a), FINAL.y + ONDES[k] * Math.sin(a)]);

// Un trou noir : un point par masse solaire, et son horizon.
const trou = (P: Pinceau, x: number, y: number, n: number) => {
  P.spirale(x, y, n, { ecart: ECART, r: 1.45, c: "encre", t0: 0, t1: 0.35 });
  P.cercle(x, y, ECART * Math.sqrt(n) + 4, { pas: 2.2, r: 0.6, c: "gris" });
};

export const dessin: Dessin = (P) => {
  // Le décor : la spirale où ils se rapprochent, et le chemin vers la fusion.
  P.trace(Array.from({ length: 40 }, (_, k) => { const a = (k / 39) * 3.4 * Math.PI, r = 56 - (k / 39) * 46; return [78 + r * Math.cos(a) * 0.55, 121 + r * Math.sin(a)]; }), { pas: 3.4, r: 0.6, c: "pale" });
  P.ligne(128, 121, 180, 121, { pas: 3.4, r: 0.7, c: "pale" });
  for (const s of [-1, 1]) P.ligne(180, 121, 173, 121 + 6 * s, { pas: 2.4, r: 0.7, c: "pale" });
  // Les deux trous noirs : 36 et 29 masses solaires.
  TROUS.slice(0, 2).forEach(({ x, y, n }) => {
    P.etape("souffle");
    trou(P, x, y, n);
    P.texte(x - 46, y, String(n), { police: "titre", taille: 20, c: "encre", aligne: "right" });
  });
  // Le trou noir final : 62.
  P.etape("souffle");
  trou(P, FINAL.x, FINAL.y, FINAL.n);
  P.texte(FINAL.x, 200, "62", { police: "titre", taille: 22, c: "encre" });
  // Les 3 qui manquent : partis en ondes gravitationnelles.
  P.etape("carillon");
  ONDES.forEach((r, k) => {
    for (let j = 0; j <= 18; j++) {
      const a = -0.9 + (1.8 * j) / 18;
      P.point(FINAL.x + r * Math.cos(a), FINAL.y + r * Math.sin(a), 0.7, "rose", 0.06 * k);
    }
  });
  PARTIES.forEach(([x, y], k) => P.bille(x, y, 3, "rose", 0.15 + 0.06 * k));
  P.texte(330, 121, "3", { police: "titre", taille: 22, c: "rose" });
};

// Chaque trou noir tourne sur lui-même ; les ondes s'éloignent du trou final et reviennent.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") {
    const a = Math.atan2(p.y - FINAL.y, p.x - FINAL.x);
    const s = 3 * Math.sin(t * 1.8);
    return [s * Math.cos(a), s * Math.sin(a), 1, 1];
  }
  if (p.c === "encre") {
    const k = proche(p.x, p.y, CENTRES);
    return [...tourne(p, TROUS[k].x, TROUS[k].y, t * (k === 2 ? 0.25 : 0.5)), 1, 1];
  }
  return [0, 0, 1, 1];
};
