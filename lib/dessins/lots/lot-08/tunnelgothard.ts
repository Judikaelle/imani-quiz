/* a562cf93-7a33-4b3a-97d8-438a46a41ef2 — Inauguré en 2016 et long de 57,1 km, quel est le plus long tunnel ferroviaire du monde ? → Le tunnel de base du Saint-Gothard. Un massif alpin, percé tout en bas, à la hauteur des vallées : plus de 2 000 m de roche au-dessus du tunnel, et ses 57,1 km d'un portail à l'autre. */
import { aplat, dansPoly, distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "tunnelgothard";
const SOL = 200;
const X0 = 44, X1 = 316; // les deux portails
const YT = 183; // l'axe du tunnel
const MASSIF = [[24, SOL], [58, 150], [78, 158], [104, 104], [122, 116], [152, 46], [176, 82], [196, 66], [224, 108], [244, 98], [276, 146], [296, 140], [336, SOL]];
export const dessin: Dessin = (P) => {
  // Le décor : le fond des vallées.
  P.ligne(14, SOL, 346, SOL, { pas: 3.4, r: 0.6, c: "pale" });
  // Le massif du Saint-Gothard.
  P.etape("souffle");
  aplat(P, MASSIF, (_x, y) => (y < 92 && P.rng() < 0.6 ? "pale" : "gris"), { fond: 0.22, bord: 3, proba: (x, y) => (Math.abs(y - YT) < 7 && x > X0 - 3 && x < X1 + 3 ? 0 : 0.22 + 0.78 * Math.exp(-distBord(x, y, MASSIF) / 3)) });
  // Le tunnel, tout en bas, d'une vallée à l'autre.
  P.etape("goutte");
  for (const y of [YT - 5, YT + 5]) P.ligne(X0, y, X1, y, { pas: 2.2, r: 0.9, c: "encre", t0: 0, t1: 0.4 });
  for (const x of [X0, X1]) P.trace([[x, YT + 6], [x, YT - 4], [x + (x < 180 ? 5 : -5), YT - 7]], { pas: 1.6, r: 0.9, c: "encre", t0: x < 180 ? 0 : 0.4, t1: x < 180 ? 0 : 0.4 });
  // La roche au-dessus : plus de 2 000 m sous le sommet.
  P.etape("goutte");
  P.ligne(152, 54, 152, YT - 9, { pas: 3, r: 0.8, c: "encre", t0: 0, t1: 0.3 });
  P.trace([[148, 60], [152, 54], [156, 60]], { pas: 1.5, r: 0.8, c: "encre" });
  P.trace([[148, YT - 15], [152, YT - 9], [156, YT - 15]], { pas: 1.5, r: 0.8, c: "encre", t0: 0.3, t1: 0.3 });
  P.texte(160, 132, "> 2 000 m", { aligne: "left", police: "sans", gras: true, taille: 13, c: "encre" });
  // Sa longueur, d'un portail à l'autre.
  P.etape("carillon");
  P.ligne(X0, 212, X1, 212, { pas: 2.6, r: 0.9, c: "rose", t0: 0, t1: 0.3 });
  for (const x of [X0, X1]) P.ligne(x, 206, x, 218, { pas: 2, r: 0.9, c: "rose" });
  P.texte(180, 230, "57,1 km", { police: "sans", gras: true, taille: 17, c: "rose" });
};
// Un train traverse : une lueur file dans le tunnel, d'un portail à l'autre.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 2 || !dansPoly(p.x, YT - 20, MASSIF)) return [0, 0, 1, 1];
  const u = p.x - (X0 + ((t * 70) % (X1 - X0 + 60)) - 30);
  return [0, 0, 1 + 0.9 * Math.exp(-(u * u) / 120), 1];
};
