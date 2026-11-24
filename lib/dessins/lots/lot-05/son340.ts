/* 966202cd-dd53-4f2a-8153-b53373e28317 — Quelle est la vitesse du son dans l'air, approximativement, au niveau de la mer ? → 340 m/s. En une seconde, le son parcourt 340 m dans l'air, et plus de quatre fois cette distance dans l'eau. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "son340";

// Une longueur = 340 m. Dans l'eau, environ 1 480 m : 4,35 longueurs.
const L = 66, X0 = 30, SURFACE = 118, AIR = 78, EAU = 172;
const EAU_FIN = X0 + 4.35 * L;

// Des ondes « ))) » d'un bout à l'autre d'une longueur.
const ondes = (P: Parameters<Dessin>[0], a: number, b: number, y: number, c: "rose" | "bleu" | "encre", pasOnde: number) => {
  for (let x = a + 5; x < b - 5; x += pasOnde)
    for (let k = -5; k <= 5; k++) {
      const u = k / 5;
      P.point(x + 3.5 * (1 - u * u), y + 9 * u, 0.85, c, (0.15 * (x - a)) / Math.max(1, b - a));
    }
};

export const dessin: Dessin = (P) => {
  // La surface de la mer ; l'eau en dessous.
  for (let x = 16; x <= 344; x += 3) P.point(x, SURFACE + 2.5 * Math.sin(x * 0.09), 0.8, "bleu");
  P.semer((x, y) => y > SURFACE + 6 + 2.5 * Math.sin(x * 0.09), [16, SURFACE + 4, 344, 222], { d: 4.5, r: 0.6, c: "pale", proba: (_x, y) => (Math.abs(y - EAU) < 18 ? 0 : 0.6) });
  // Le point de départ : une source, et sa seconde de trajet.
  P.etape("goutte");
  P.ligne(X0, AIR - 22, X0, EAU + 22, { pas: 2.4, r: 1, c: "encre" });
  // Dans l'eau : quatre longueurs, et encore un bout.
  for (let k = 0; k < 4; k++) {
    P.etape("tic");
    ondes(P, X0 + k * L, X0 + (k + 1) * L, EAU, "bleu", 11);
    P.ligne(X0 + (k + 1) * L, EAU - 12, X0 + (k + 1) * L, EAU + 12, { pas: 2.4, r: 0.95, c: "encre" });
  }
  P.etape("goutte");
  ondes(P, X0 + 4 * L, EAU_FIN, EAU, "bleu", 11);
  // Dans l'air : une seule longueur, 340 m.
  P.etape("carillon");
  ondes(P, X0, X0 + L, AIR, "rose", 11);
  P.ligne(X0 + L, AIR - 12, X0 + L, AIR + 12, { pas: 2.6, r: 0.8, c: "rose" });
  P.texte(X0 + L + 16, AIR + 8, "340 m/s", { police: "sans", gras: true, taille: 24, c: "rose", aligne: "left" });
};

// Les ondes avancent, dans l'air comme dans l'eau ; la mer ondule à peine.
export const vie: Vie = vies.selon(
  [(p) => p.e === 0, vies.flotte({ ampl: 1, v: 0.9, onde: 0.05 })],
  [(p) => p.c === "rose" || (p.c === "bleu" && p.e > 1), vies.vague({ v: 120, ampl: 0.8, large: 160, long: 340 })],
);
