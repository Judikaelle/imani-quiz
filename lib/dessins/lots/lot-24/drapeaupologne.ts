/* d077a5e1-7104-4ada-885b-f68017be79be — Quel pays correspond à ce drapeau ? → Pologne. Les armoiries, un aigle blanc couronné sur un écu rouge, puis le drapeau qui en tire ses couleurs : blanc en haut, rouge en bas, aux proportions 5 × 8. */
import { dansPoly, distBord, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "drapeaupologne";

// L'écu, centré en (EX, EY) : un haut droit, un bas arrondi.
const EX = 84, EY = 118;
const ECU = (x: number, y: number) => {
  const dx = x - EX, dy = y - EY;
  if (dy < -44 || Math.abs(dx) > 38) return false;
  if (dy <= 6) return true;
  return (dx / 38) ** 2 + ((dy - 6) / 46) ** 2 <= 1;
};
// L'aigle, ailes levées, tête tournée vers la gauche de qui regarde.
const S = 1.25;
const AIGLE_BRUT: [number, number][] = [
  [-12, -17], [-8, -21], [-4, -23], [0, -21], [2, -15],
  [6, -12], [12, -20], [18, -24], [24, -22], [26, -14], [22, -12], [27, -6], [22, -4], [25, 2], [19, 2], [21, 8], [14, 6], [8, 6],
  [8, 10], [14, 16], [16, 21], [11, 19], [7, 14], [5, 18], [8, 27], [3, 24], [0, 29], [-3, 24], [-8, 27], [-5, 18],
  [-7, 14], [-11, 19], [-16, 21], [-14, 16], [-8, 10],
  [-8, 6], [-14, 6], [-21, 8], [-19, 2], [-25, 2], [-22, -4], [-27, -6], [-22, -12], [-26, -14], [-24, -22], [-18, -24], [-12, -20], [-6, -12],
  [-4, -14], [-8, -15], [-11, -16],
];
const AIGLE: [number, number][] = AIGLE_BRUT.map(([x, y]): [number, number] => [EX + x * S, EY - 2 + y * S]);
// L'aigle et son liseré de 1,3, rastérisés une fois au demi-pixel : l'écu les lit au lieu de mesurer 51 côtés à chaque grain.
const [AX0, AY0] = [Math.min(...AIGLE.map((p) => p[0])) - 2, Math.min(...AIGLE.map((p) => p[1])) - 2];
const [AW, AH] = [Math.ceil((Math.max(...AIGLE.map((p) => p[0])) + 2 - AX0) * 2), Math.ceil((Math.max(...AIGLE.map((p) => p[1])) + 2 - AY0) * 2)];
let masque: Uint8Array | null = null;
const dansAigle = (x: number, y: number) => {
  if (!masque) {
    masque = new Uint8Array(AW * AH);
    for (let j = 0; j < AH; j++)
      for (let i = 0; i < AW; i++) {
        const [px, py] = [AX0 + (i + 0.5) / 2, AY0 + (j + 0.5) / 2];
        masque[j * AW + i] = dansPoly(px, py, AIGLE) || distBord(px, py, AIGLE) < 1.3 ? 1 : 0;
      }
  }
  const [i, j] = [Math.floor((x - AX0) * 2), Math.floor((y - AY0) * 2)];
  return i >= 0 && j >= 0 && i < AW && j < AH && masque[j * AW + i] === 1;
};
const COURONNE: [number, number][] = [[-8, -24], [-8, -30], [-6, -27], [-4, -31], [-2, -27], [0, -30], [0, -24]].map(([x, y]): [number, number] => [EX + x * S, EY - 2 + y * S]);

// Le drapeau : 8 de large pour 5 de haut, le blanc au-dessus du rouge.
const FX = 172, FY = 66, FL = 160, FH = (FL * 5) / 8;
const MILIEU = FY + FH / 2;

export const dessin: Dessin = (P) => {
  // Le décor : la hampe.
  P.ligne(FX - 3, FY - 8, FX - 3, 222, { pas: 2.4, r: 0.8, c: "gris" });
  P.bille(FX - 3, FY - 10, 2.6, "gris", 0);
  // Les armoiries : l'aigle blanc, en réserve dans l'écu rouge, couronné d'or.
  P.etape("souffle");
  forme(P, (x, y) => ECU(x, y) && !dansAigle(x, y), [EX - 39, EY - 45, EX + 39, EY + 53], "rouge", { d: 1.45, r: 0.75, fond: 0.55 });
  P.trace(AIGLE, { ferme: true, pas: 1.6, r: 0.55, c: "gris", t0: 0.1, t1: 0.35 });
  P.semer((x, y) => dansPoly(x, y, COURONNE), [EX - 11, EY - 42, EX + 1, EY - 31], { d: 0.9, r: 0.6, c: "jaune", t: () => 0.35 });
  P.point(EX - 14.5, EY - 23.5, 1.1, "jaune", 0.35);
  // Le blanc, en haut.
  P.etape("goutte");
  P.trace([[FX, MILIEU], [FX, FY], [FX + FL, FY], [FX + FL, MILIEU]], { pas: 1.9, r: 0.7, c: "gris", t0: 0, t1: 0.25 });
  P.semer((x, y) => y > FY + 1 && y < MILIEU - 1, [FX + 1, FY + 1, FX + FL - 1, MILIEU], { d: 4.2, r: 0.5, c: "pale", proba: () => 0.5 });
  // Le rouge, en bas : c'est la Pologne.
  P.etape("carillon");
  P.semer(() => true, [FX, MILIEU, FX + FL, FY + FH], {
    d: 1.55,
    r: 0.78,
    c: "rouge",
    proba: (x, y) => 0.42 + 0.58 * Math.exp(-Math.min(x - FX, FX + FL - x, y - MILIEU, FY + FH - y) / 3),
    t: (x) => (0.3 * (x - FX)) / FL,
  });
  P.texte(FX + FL / 2, FY + FH + 34, "Pologne", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// Le drapeau flotte au vent, immobile contre sa hampe.
export const vie: Vie = (p, _i, t) => {
  if (p.x < FX - 0.5 || p.y > FY + FH + 2) return [0, 0, 1, 1];
  const u = (p.x - FX) / FL;
  return [0, 3 * u * Math.sin(t * 2.4 - u * 5), 1, 1];
};
