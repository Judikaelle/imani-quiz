/* 1c77e98c-48d9-4ced-9856-b79940c22664 — Quelle est la valeur approximative du nombre pi (π) ? → 3,14. Le tour d'un cercle, déroulé à plat, contient trois fois son diamètre et un petit bout, et les décimales filent sans fin. */
import { dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "pideroule";

const D = 78, R = D / 2, SOL = 168, X0 = 62;
const CX = X0, CY = SOL - R; // la roue pose son point de départ sur le sol
const FIN = X0 + Math.PI * D;
const BARRE = SOL + 16;

export const dessin: Dessin = (P) => {
  // La roue, et son diamètre.
  P.etape("souffle");
  P.cercle(CX, CY, R, { pas: 2.1, r: 1, c: "encre", t0: 0, t1: 0.3 });
  P.ligne(CX - R + 3, CY, CX + R - 3, CY, { pas: 2.2, r: 1.3, c: "bleu", t0: 0.3, t1: 0.4 });
  // Son tour, déroulé sur le sol.
  P.etape("souffle");
  P.ligne(X0, SOL, FIN, SOL, { pas: 2.1, r: 1, c: "encre", t0: 0, t1: 0.4 });
  // Trois diamètres couchés dessous.
  for (let k = 0; k < 3; k++) {
    P.etape("goutte");
    const a = X0 + k * D + 2.5, b = X0 + (k + 1) * D - 2.5;
    for (const dy of [-1.6, 1.6]) P.ligne(a, BARRE + dy, b, BARRE + dy, { pas: 2.2, r: 1.2, c: "bleu", t0: 0, t1: 0.15 });
    P.texte((a + b) / 2, BARRE + 20, String(k + 1), { police: "titre", taille: 18, c: "bleu" });
  }
  // Et le petit bout qui reste.
  P.etape("carillon");
  const a = X0 + 3 * D + 2.5;
  for (const dy of [-1.6, 1.6]) P.ligne(a, BARRE + dy, FIN, BARRE + dy, { pas: 1.6, r: 1.3, c: "rose" });
  P.texte(330, 70, "3,14159…", { police: "titre", taille: 34, c: "rose", aligne: "right" });
};

// La roue tourne sur elle-même ; le bout qui reste bat doucement.
export const vie: Vie = vies.selon(
  [(p) => dist(p.x, p.y, CX, CY) < R + 2 && p.y < SOL - 2, vies.tourne(CX, CY, { v: 0.35 })],
  [(p) => p.c === "rose", (_p, _i, t) => [0, 0, 1 + 0.4 * Math.max(0, Math.sin(t * 2.4)), 1]],
);
