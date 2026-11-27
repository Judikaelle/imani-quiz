/* 48daf142-0784-4114-bcf4-375946c0584b — Comment appelle-t-on, en probabilités, deux événements dont la réalisation de l'un n'influence en rien la probabilité de réalisation de l'autre ? → Des événements indépendants. Un dé et une pièce lancés chacun de son côté, sur deux trajectoires qui ne se croisent pas, séparés par une cloison rose. */
import { aplat, dist, etoile, forme, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "probaindependants";

const TABLE = 186;
const SEP = 188;
// Le dé : la face avant, le dessus, le côté droit.
const AV: [number, number][] = [[64, 120], [124, 120], [124, 180], [64, 180]];
const DESSUS: [number, number][] = [[64, 120], [84, 103], [144, 103], [124, 120]];
const COTE: [number, number][] = [[124, 120], [144, 103], [144, 163], [124, 180]];
// La pièce, en l'air au-dessus de sa moitié de table.
const PX = 268, PY = 98, PR = 27;

export const dessin: Dessin = (P) => {
  // Le décor : la table.
  P.ligne(22, TABLE, 338, TABLE, { pas: 3.4, r: 0.6, c: "pale" });
  // Le dé, retombé sur la table au bout de sa course.
  P.etape("souffle");
  P.trace([[24, 30], [50, 22], [74, 40], [92, 84]], { pas: 5, r: 0.7, c: "gris", t0: 0, t1: 0.2 });
  aplat(P, AV, "encre", { fond: 0.08, bord: 2.5 });
  aplat(P, DESSUS, "encre", { fond: 0.08, bord: 2.5 });
  aplat(P, COTE, "encre", { fond: 0.35, bord: 3 });
  // 5 en face, 1 dessus, 3 sur le côté : trois faces qui se touchent.
  for (const [x, y] of [[94, 150], [78, 134], [110, 134], [78, 166], [110, 166]]) P.bille(x, y, 4.6, "encre", 0.2);
  P.bille(104, 111.5, 3.6, "encre", 0.2);
  for (const [u, v] of [[0.25, 46], [0.5, 30], [0.75, 14]]) P.bille(124 + 20 * u, 120 - 17 * u + v, 3, "encre", 0.2);
  // La pièce, lancée de l'autre côté, qui monte sur sa propre trajectoire.
  P.etape("goutte");
  P.trace([[322, 180], [318, 156], [306, 134], [292, 118]], { pas: 5, r: 0.7, c: "gris", t0: 0, t1: 0.2 });
  forme(P, (x, y) => dist(x, y, PX, PY) <= PR, [PX - PR, PY - PR, PX + PR, PY + PR], (x, y) => (dist(x, y, PX, PY) > PR - 4 ? "orange" : "jaune"), { d: 1.3, fond: 0.35 });
  P.cercle(PX, PY, PR - 5, { pas: 2.2, r: 0.6, c: "orange" });
  etoile(P, PX, PY, 10, "orange", 0.1);
  // La réponse : une cloison entre les deux, chacun ignore l'autre.
  P.etape("carillon");
  P.ligne(SEP, 26, SEP, TABLE + 6, { pas: 4.2, r: 1.15, c: "rose", t0: 0, t1: 0.25 });
  P.texte(SEP, 220, "indépendants", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// Le dé se balance sur son arête, la pièce tourne sur elle-même : chacun à son rythme.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1 && p.x > 60) return [...tourne(p, 124, 180, 0.035 * Math.sin(t * 1.7)), 1, 1];
  if (p.e === 2 && dist(p.x, p.y, PX, PY) <= PR + 1) return [(p.x - PX) * (Math.cos(t * 2.3) - 1) * 0.5, 0, 1, 1];
  return [0, 0, 1, 1];
};
