/* d8406390-c52e-4b14-941d-b720ceee3841 — Quel problème géométrique célèbre, vieux de plus de 2000 ans, la démonstration par Ferdinand von Lindemann en 1882 de la transcendance de π a-t-elle définitivement réglé, en le prouvant impossible ? → La quadrature du cercle. Un cercle de rayon 1 et le carré de même aire, posé dessus : son côté, √π, est ce qu'on ne sait pas tracer — le carré respire sans jamais se fixer. */
import { forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "quadraturepi";

const CX = 180, CY = 116, R = 64;
// Même aire : côté² = π R².
const DEMI = (R * Math.sqrt(Math.PI)) / 2;
const [G, D, H, B] = [CX - DEMI, CX + DEMI, CY - DEMI, CY + DEMI];

export const dessin: Dessin = (P) => {
  // Le décor : la règle et le compas, les deux seuls outils permis.
  P.trace([[28, 206], [118, 206], [118, 218], [28, 218]], { ferme: true, pas: 2.2, r: 0.6, c: "gris" });
  for (let x = 36; x <= 112; x += 9) P.ligne(x, 206, x, x % 18 ? 210 : 212, { pas: 1.6, r: 0.5, c: "gris" });
  P.cercle(304, 168, 3.5, { pas: 1.6, r: 0.6, c: "gris" });
  P.ligne(304, 164, 304, 156, { pas: 1.6, r: 0.6, c: "gris" });
  P.ligne(302, 172, 288, 218, { pas: 2, r: 0.65, c: "gris" });
  P.ligne(306, 172, 318, 212, { pas: 2, r: 0.65, c: "gris" });
  P.ligne(318, 212, 320, 218, { pas: 1.2, r: 0.8, c: "encre" });
  // Le cercle, et son rayon : 1.
  P.etape("souffle");
  forme(P, (x, y) => Math.hypot(x - CX, y - CY) <= R, [CX - R, CY - R, CX + R, CY + R], "bleu", { d: 1.6, fond: 0.16 });
  P.etape("goutte");
  P.ligne(CX, CY, CX + R * Math.cos(-0.5), CY + R * Math.sin(-0.5), { pas: 2.2, r: 0.75, c: "bleu" });
  P.bille(CX, CY, 2.4, "bleu", 0);
  P.texte(CX + 24, CY - 22, "1", { police: "sans", gras: true, taille: 15, c: "bleu" });
  // Le carré de même aire, posé sur lui : ses coins débordent, ses côtés rentrent.
  P.etape("souffle");
  P.trace([[G, B], [G, H], [D, H], [D, B]], { pas: 2, r: 0.9, c: "encre", t0: 0, t1: 0.3 });
  // Son côté : √π, qu'aucune règle ni aucun compas ne trace.
  P.etape("carillon");
  P.ligne(G, B, D, B, { pas: 1.6, r: 1.15, c: "rose", t0: 0, t1: 0.2 });
  P.texte(CX, B + 22, "√π", { police: "titre", taille: 24, c: "rose" });
};

// Le carré cherche sa taille, grandit et rétrécit, sans jamais tomber juste.
export const vie: Vie = vies.respire(CX, CY, { filtre: (p) => p.e >= 3, ampl: 0.035, v: 1.3 });
