/* 834218f1-1c72-498a-a12b-fc308f2d48b4 — En 1904, quel physicien propose le modèle atomique dit du « plum pudding » (pudding aux prunes) ? → Joseph John Thomson. L'atome de Thomson : une boule de pâte chargée « + », où les électrons viennent se piquer un à un, comme des prunes. */
import { dist, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "atomethomson";

const CX = 180, CY = 116, R = 88;
// Les charges positives de la pâte, et les électrons semés dedans.
const PLUS: [number, number][] = [
  [180, 52], [130, 80], [230, 84], [110, 118], [144, 118], [216, 122], [250, 121], [126, 158], [182, 152], [238, 162], [178, 188],
];
const ELECTRONS: [number, number][] = [
  [152, 54], [208, 56], [104, 96], [182, 88], [254, 98], [120, 136], [180, 122], [246, 142], [150, 182], [206, 178],
];

export const dessin: Dessin = (P) => {
  // La pâte, chargée positivement.
  P.etape("souffle");
  forme(P, (x, y) => dist(x, y, CX, CY) <= R, [CX - R, CY - R, CX + R, CY + R], (x, y) => (dist(x, y, CX, CY) > R - 3 ? "orange" : "jaune"), { d: 1.7, fond: 0.16, e: 2.6 });
  for (const [x, y] of PLUS) {
    P.ligne(x - 4, y, x + 4, y, { pas: 1.3, r: 0.8, c: "orange" });
    P.ligne(x, y - 4, x, y + 4, { pas: 1.3, r: 0.8, c: "orange" });
  }
  // Les électrons, piqués dans la pâte comme des prunes.
  ELECTRONS.forEach(([x, y], k) => {
    const fin = k === ELECTRONS.length - 1;
    P.etape(fin ? "carillon" : "tic");
    P.bille(x, y, 6.5, "violet", 0);
    P.cercle(x, y, 6.5, { pas: 1.3, r: 0.75, c: "indigo" });
    if (fin) P.texte(CX, 226, "Thomson, 1904", { police: "sans", gras: true, taille: 16, c: "rose" });
  });
};

// La pâte respire doucement ; chaque électron tremble dans sa place, sans en sortir.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1) {
    const s = 0.012 * Math.sin(t * 1.4);
    return [(p.x - CX) * s, (p.y - CY) * s, 1, 1];
  }
  const k = p.e - 2;
  return [1.3 * Math.sin(t * 2.3 + k * 1.9), 1.3 * Math.cos(t * 1.9 + k * 2.6), 1, 1];
};
