/* f6e5751c-8480-4b43-9d00-d74c23cbfdea — Comment appelle-t-on le phénomène ondulatoire par lequel deux ou plusieurs ondes qui se superposent peuvent s'additionner ou s'annuler mutuellement ? → Les interférences. Le casque antibruit : l'onde du bruit, plus l'onde inversée que le casque lui superpose, égale un trait plat. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "ondesantibruit";

const X0 = 48, X1 = 268;
const AMP = 17, K = (2 * Math.PI) / 62;
// Trois rangées : le bruit, l'onde inversée, leur somme.
const Y = [52, 122, 196];
const onde = (signe: number, y0: number) => (x: number) => y0 - signe * AMP * Math.sin(K * (x - X0));
const courbe = (f: (x: number) => number): [number, number][] => Array.from({ length: 221 }, (_, k): [number, number] => [X0 + k, f(X0 + k)]);

export const dessin: Dessin = (P) => {
  // Le décor : l'axe de chaque rangée.
  for (const y of Y) P.ligne(X0 - 6, y, X1 + 6, y, { pas: 3.4, r: 0.5, c: "pale" });
  // L'onde du bruit.
  P.etape("souffle");
  P.trace(courbe(onde(1, Y[0])), { pas: 1.7, r: 1.15, c: "gris", t0: 0, t1: 0.3 });
  P.texte(X1 + 14, Y[0], "bruit", { police: "sans", gras: true, taille: 15, c: "gris", aligne: "left" });
  // Le casque y ajoute son onde inversée : une bosse sous chaque creux.
  P.etape("souffle");
  P.texte(24, Y[1], "+", { police: "titre", taille: 26, c: "encre" });
  P.trace(courbe(onde(-1, Y[1])), { pas: 1.7, r: 1.15, c: "bleu", t0: 0, t1: 0.3 });
  // La réponse : elles s'annulent, et il ne reste qu'un trait plat.
  P.etape("carillon");
  P.texte(24, Y[2], "=", { police: "titre", taille: 26, c: "encre" });
  P.ligne(X0, Y[2], X1, Y[2], { pas: 1.7, r: 1.25, c: "rose", t0: 0, t1: 0.3 });
  P.texte(X1 + 14, Y[2], "silence", { police: "sans", gras: true, taille: 15, c: "rose", aligne: "left" });
};

// Les deux ondes avancent ensemble, toujours en opposition : la somme reste plate.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 1 && p.e !== 2) return [0, 0, 1, 1];
  const signe = p.e === 1 ? 1 : -1;
  const dy = -signe * AMP * (Math.sin(K * (p.x - X0) - t * 1.6) - Math.sin(K * (p.x - X0)));
  return [0, dy, 1, 1];
};
