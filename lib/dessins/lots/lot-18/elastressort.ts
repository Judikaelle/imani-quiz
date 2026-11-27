/* d23ec46a-1684-4e24-9b96-8730187c7f99 — Comment appelle-t-on la propriété d'un matériau à retrouver sa forme initiale après avoir subi une déformation, tant qu'une limite n'est pas dépassée ? → L'élasticité. Deux ressorts pendus au même support : celui qu'on a tiré sans passer la limite est revenu à sa longueur ; celui qu'on a tiré au-delà reste allongé, ses spires ouvertes. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "elastressort";

const PLAFOND = 34;
const REPOS = 128; // la longueur d'un ressort au repos : là où il revient
const LIMITE = 168; // au-delà, il ne revient plus
const XA = 116, XB = 244, LARG = 13;
const SPIRES = 9, PAS = (REPOS - PLAFOND - 6) / SPIRES;

/** Un ressort : ses spires, plus épaisses devant ; `pas(k)` donne la hauteur de la spire k. */
function ressort(P: Pinceau, x: number, pas: (k: number) => number, c: Couleur): number {
  let y = PLAFOND;
  P.ligne(x, PLAFOND - 2, x, PLAFOND + 3, { pas: 1.5, r: 0.9, c });
  y += 3;
  for (let k = 0; k < SPIRES; k++) {
    const h = pas(k);
    for (let i = 0; i < 26; i++) {
      const u = i / 26;
      const a = 2 * Math.PI * u;
      P.point(x + LARG * Math.sin(a), y + h * u, Math.cos(a) > 0 ? 1 : 0.6, c, (0.3 * (k + u)) / SPIRES);
    }
    y += h;
  }
  P.ligne(x, y, x, y + 6, { pas: 1.5, r: 0.9, c, t0: 0.3, t1: 0.32 });
  return y + 6;
}

/** Une flèche verticale, d'un bout ou des deux. */
function fleche(P: Pinceau, x: number, y0: number, y1: number, c: Couleur, double: boolean) {
  P.ligne(x, y0, x, y1, { pas: 2.2, r: 0.9, c, t0: 0, t1: 0.2 });
  for (const [y, s] of double ? [[y1, 1], [y0, -1]] : [[y1, 1]]) {
    P.ligne(x, y, x - 5, y - 6 * s, { pas: 1.6, r: 0.9, c, t0: 0.2, t1: 0.25 });
    P.ligne(x, y, x + 5, y - 6 * s, { pas: 1.6, r: 0.9, c, t0: 0.2, t1: 0.25 });
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : le support, et la longueur au repos.
  P.ligne(60, PLAFOND - 3, 300, PLAFOND - 3, { pas: 2, r: 0.9, c: "gris" });
  for (let x = 64; x <= 296; x += 8) P.ligne(x, PLAFOND - 4, x + 6, PLAFOND - 12, { pas: 2, r: 0.55, c: "pale" });
  P.ligne(70, REPOS, 290, REPOS, { pas: 4, r: 0.6, c: "pale" });
  // Le premier ressort, au repos.
  P.etape("goutte");
  ressort(P, XA, () => PAS, "encre");
  // La limite.
  P.etape("goutte");
  P.ligne(70, LIMITE, 290, LIMITE, { pas: 3.4, r: 0.8, c: "rouge" });
  // Le second, tiré au-delà : ses spires du bas restent ouvertes, il ne revient pas.
  P.etape("faux");
  const bout = ressort(P, XB, (k) => (k < 3 ? PAS : PAS * 2.35), "gris");
  fleche(P, XB + 30, REPOS + 4, bout, "gris", false);
  P.texte(XB, 222, "plastique", { police: "sans", gras: true, taille: 15, c: "gris" });
  // Le premier, tiré sans passer la limite, est revenu : l'élasticité.
  P.etape("carillon");
  fleche(P, XA + 30, REPOS + 4, LIMITE - 8, "rose", true);
  P.texte(XA, 222, "élastique", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Le premier ressort s'étire et revient, sans jamais toucher la limite ; le second, lui, ne bouge plus.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 1) return [0, 0, 1, 1];
  const s = 0.16 * (1 - Math.cos(t * 2.2)) * 0.5;
  return [0, (p.y - PLAFOND) * s, 1, 1];
};
