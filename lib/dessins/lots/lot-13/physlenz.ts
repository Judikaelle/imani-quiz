/* a3090144-374b-407c-a96e-d16b57d2bf50 — Que stipule la loi de Lenz à propos du courant électrique induit par la variation d'un champ magnétique ? → Le courant induit s'oppose toujours, par ses effets, à la cause qui l'a produit. Un aimant pousse son pôle nord vers une spire : le courant induit y fait un nord en face, qui le repousse — la flèche rose s'oppose au mouvement, comme le signe moins de e = −dΦ/dt. */
import { anneau, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "physlenz";

const AX0 = 36, AX1 = 146, AY = 112, AH = 13;
const SX = 238, SRX = 16, SRY = 56;

function fleche(P: Pinceau, x0: number, x1: number, y: number, c: Couleur) {
  const s = Math.sign(x1 - x0);
  P.ligne(x0, y, x1, y, { pas: 1.8, r: 0.9, c, t0: 0, t1: 0.25 });
  for (const d of [-1, 1]) P.ligne(x1, y, x1 - s * 8, y + d * 6, { pas: 1.6, r: 0.9, c, t0: 0.25, t1: 0.3 });
}

export const dessin: Dessin = (P) => {
  // Le décor : l'axe commun de l'aimant et de la spire.
  P.ligne(20, AY, 340, AY, { pas: 3.4, r: 0.55, c: "pale" });
  // L'aimant : sud en bleu, nord en rouge, tourné vers la spire.
  P.etape("souffle");
  const mi = (AX0 + AX1) / 2;
  P.semer((x, y) => Math.abs(y - AY) <= AH && x >= AX0 && x <= AX1, [AX0, AY - AH, AX1, AY + AH], {
    d: 1.25,
    r: 0.75,
    c: (x) => (x < mi ? "bleu" : "rouge"),
    proba: (x, y) => 0.3 + 0.7 * Math.exp(-Math.min(x - AX0, AX1 - x, AH - Math.abs(y - AY)) / 2),
  });
  P.texte(AX0 + 27, AY + 6, "S", { police: "titre", taille: 18, c: "encre" });
  P.texte(AX1 - 27, AY + 6, "N", { police: "titre", taille: 18, c: "encre" });
  // Il avance vers la spire.
  P.etape("goutte");
  fleche(P, 60, 132, AY - 32, "gris");
  // La spire de cuivre.
  P.etape("souffle");
  anneau(P, SX, AY, SRX, SRY, 4, "orange");
  // Le courant induit y circule.
  P.etape("goutte");
  for (const [y, s] of [[AY - SRY + 2, 1], [AY + SRY - 2, -1]] as const)
    for (const d of [-1, 1]) P.ligne(SX + s * 3, y, SX - s * 6, y + d * 6, { pas: 1.4, r: 0.95, c: "encre", t0: 0, t1: 0.1 });
  // Il fait un nord en face de l'aimant, qui le repousse : il s'oppose à sa cause.
  P.etape("carillon");
  P.texte(SX - SRX - 18, AY + 6, "N", { police: "titre", taille: 18, c: "rose" });
  fleche(P, 132, 60, AY + 34, "rose");
  P.texte(180, 214, "e = −dΦ/dt", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// La lumière du courant court autour de la spire ; l'aimant avance et se fait repousser.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 3) {
    const a = Math.atan2((p.y - AY) / SRY, (p.x - SX) / SRX) / (2 * Math.PI) + 0.5;
    let u = (a + t * 0.35) % 1;
    if (u < 0) u += 1;
    return [0, 0, 1 + 0.6 * Math.exp(-(Math.min(u, 1 - u) ** 2) / 0.004), 1];
  }
  if (p.e === 2) return [2.5 * Math.sin(t * 2), 0, 1, 1];
  if (p.e === 5) return [-2.5 * Math.max(0, Math.sin(t * 2)), 0, 1, 1];
  return [0, 0, 1, 1];
};
