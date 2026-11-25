/* adf29521-e59f-4cc2-b312-af398c5468eb — Quel modèle historique (Emil Fischer, 1894) décrit la spécificité entre une enzyme et son substrat par une correspondance de formes rigides ? → Le modèle clé-serrure. Une enzyme dont le dessus est creusé d'encoches, et au-dessus le substrat en forme de clé, dont les dents ont exactement la forme de ces encoches : une fois posé, il descend s'y emboîter. */
import { dansPoly, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "biocleserrure";

const SURFACE = 132; // le dessus de l'enzyme, où vient s'appuyer la lame de la clé
const ECART = 28; // la clé attend au-dessus de sa serrure
// Les dents de la clé (et les encoches de l'enzyme) : [x début, x fin, profondeur].
const DENTS: [number, number, number][] = [
  [176, 190, 14],
  [198, 208, 7],
  [216, 232, 18],
  [240, 250, 10],
  [258, 272, 15],
];
const LAME: [number, number, number, number] = [88, SURFACE - 14, 282, SURFACE];
const ANNEAU: [number, number] = [70, SURFACE - 28];

// La clé, posée à sa place (dy = 0) ou au-dessus (dy = -ECART).
const dansCle = (dy: number) => (x: number, y: number) => {
  const yy = y - dy;
  const da = Math.hypot(x - ANNEAU[0], yy - ANNEAU[1]);
  if (da <= 20 && da >= 8) return true;
  if (x >= LAME[0] && x <= LAME[2] && yy >= LAME[1] && yy <= LAME[3]) return true;
  return DENTS.some(([a, b, p]) => x >= a && x <= b && yy > SURFACE && yy <= SURFACE + p);
};
// L'enzyme : une grosse forme arrondie, aplatie dessus, creusée des encoches.
const CORPS: [number, number][] = [];
for (let k = 0; k <= 40; k++) {
  const a = Math.PI * (k / 40);
  CORPS.push([200 + 132 * Math.cos(a), SURFACE + 84 * Math.sin(a)]);
}
const dansEnzyme = (x: number, y: number) =>
  y >= SURFACE && dansPoly(x, y, CORPS) && !DENTS.some(([a, b, p]) => x >= a - 1 && x <= b + 1 && y <= SURFACE + p + 1);

export const dessin: Dessin = (P) => {
  // L'enzyme, avec sa serrure.
  P.etape("souffle");
  forme(P, dansEnzyme, [66, SURFACE, 334, SURFACE + 96], "vert", { d: 1.6, fond: 0.12 });
  P.texte(200, 184, "enzyme", { police: "sans", gras: true, taille: 15, c: "vert" });
  // Ses encoches, une à une.
  for (const [a, b, p] of DENTS) {
    P.etape("tic");
    P.trace([[a - 1.5, SURFACE], [a - 1.5, SURFACE + p + 1.5], [b + 1.5, SURFACE + p + 1.5], [b + 1.5, SURFACE]], { pas: 1.6, r: 0.75, c: "encre", t0: 0, t1: 0.12 });
  }
  // La clé, le substrat : ses dents ont la forme exacte des encoches.
  P.etape("carillon");
  forme(P, dansCle(-ECART), [48, SURFACE - 50 - ECART, 284, SURFACE + 20 - ECART], "rose", { d: 1.3, fond: 0.3, t: (x) => (0.3 * (x - 48)) / 236 });
  P.texte(190, SURFACE - 34 - ECART, "substrat", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// La clé descend s'emboîter dans sa serrure, s'y tient, et remonte.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose" || p.e !== 7) return [0, 0, 1, 1];
  const u = (t * 0.35) % 1;
  const k = u < 0.35 ? 0.5 - 0.5 * Math.cos((Math.PI * u) / 0.35) : u < 0.65 ? 1 : 0.5 + 0.5 * Math.cos((Math.PI * (u - 0.65)) / 0.35);
  return [0, ECART * k, 1, 1];
};
