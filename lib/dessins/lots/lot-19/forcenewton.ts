/* d3cf458d-a434-40bc-ac07-c7a2f16d3a89 — Quelle est l'unité de mesure de la force dans le Système international ? → Le newton. Un bloc d'un kilogramme poussé sur le sol : à chaque seconde, sa vitesse gagne un cran de plus (0, 1, 2, 3 m/s, flèches de longueur 0, 1, 2, 3), et la poussée qui fait ça s'écrit 1 N. */
import { aplat, rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "forcenewton";

const SOL = 146;
const M = 46; // pixels par mètre
const X0 = 62; // le devant du bloc au départ
// Partie du repos, accélérée d'un mètre par seconde au carré : x = t² / 2, v = t.
const SECONDES = [0, 1, 2, 3];
const XS = SECONDES.map((t) => X0 + M * (t * t) / 2);
const UNITE = 22; // longueur d'une flèche d'un mètre par seconde
const YV = 190;
const COTE = 46;
const BX1 = XS[3], BX0 = BX1 - COTE; // le bloc, à sa place à la troisième seconde

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(24, SOL, 340, SOL, { pas: 3.2, r: 0.6, c: "pale" });
  for (let x = 30; x < 340; x += 14) P.ligne(x, SOL + 2, x - 6, SOL + 8, { pas: 2.4, r: 0.45, c: "pale" });
  // Le bloc d'un kilogramme.
  P.etape("souffle");
  aplat(P, rect(BX0, SOL - COTE, BX1, SOL), "gris", { d: 1.4, r: 0.75, bord: 2.5, fond: 0.25 });
  P.texte((BX0 + BX1) / 2, SOL - COTE / 2 + 1, "1 kg", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Chaque seconde, où était le devant du bloc, et sa vitesse : un cran de plus.
  SECONDES.forEach((t, k) => {
    P.etape("tic");
    const x = XS[k];
    P.ligne(x, SOL + 10, x, SOL + 18, { pas: 1.3, r: 0.8, c: "encre" });
    P.texte(x, SOL + 28, String(t), { police: "sans", gras: true, taille: 11, c: "gris" });
    if (t === 0) P.bille(x, YV, 2.2, "bleu", 0);
    else {
      const L = t * UNITE;
      P.ligne(x, YV, x + L, YV, { pas: 1.4, r: 0.95, c: "bleu", t0: 0, t1: 0.15 });
      for (const s of [-1, 1]) P.ligne(x + L, YV, x + L - 6, YV + 5 * s, { pas: 1.2, r: 0.9, c: "bleu", t0: 0.15, t1: 0.2 });
      for (let j = 1; j < t; j++) P.ligne(x + j * UNITE, YV - 3, x + j * UNITE, YV + 3, { pas: 1.2, r: 0.7, c: "bleu", t0: 0.15 });
    }
  });
  // La poussée : un newton.
  P.etape("carillon");
  const yF = SOL - COTE / 2;
  P.semer(() => true, [BX0 - 58, yF - 3, BX0 - 12, yF + 3], { d: 1.2, r: 0.85, c: "rose", t: (x) => (0.2 * (x - BX0 + 58)) / 46 });
  P.semer((x, y) => Math.abs(y - yF) < (BX0 - 2 - x) * 0.7, [BX0 - 14, yF - 10, BX0 - 2, yF + 10], { d: 1, r: 0.85, c: "rose", t: () => 0.22 });
  P.texte(BX0 - 34, yF - 20, "1 N", { police: "titre", taille: 24, c: "rose" });
};

// La poussée appuie, par à-coups ; les vitesses s'allument l'une après l'autre, de la plus petite à la plus grande.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", (p, _i, t) => [1.6 * Math.max(0, Math.sin(t * 2.4)), 0, 1, 1]],
  [(p) => p.c === "bleu", vies.tour(XS.map((x, k) => [x + (k * UNITE) / 2, YV]), { v: 1.6, ampl: 1.45 })],
);
