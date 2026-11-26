/* 450154f4-c638-4422-a641-0c7e086a0289 — Culminant à 2 764 mètres, quel est le plus haut col routier de montagne (« col » au sens propre) de l'ensemble des Alpes ? → Col de l'Iseran. À gauche, la route franchit la selle entre deux sommets : un col, à 2 764 m ; à droite, une route monte un peu plus haut, à 2 802 m, mais en faisant le tour d'un sommet — pas un col. */
import { aplat, dansPoly, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "coliseran";

// Une même échelle d'altitude pour les deux montagnes.
const SOL = 214;
const yDe = (alt: number) => SOL - (alt - 2200) * 0.22;
const Y_COL = yDe(2764), Y_BOUCLE = yDe(2802);

// À gauche : deux sommets, et la selle entre eux.
const SELLE = 104;
const GAUCHE: [number, number][] = [
  [14, SOL], [30, 172], [40, 148], [48, 108], [58, 48], [66, 60], [74, 58], [SELLE, Y_COL],
  [128, 80], [142, 60], [150, 66], [162, 108], [176, 150], [196, SOL],
];
// À droite : un seul sommet, la cime, un peu au-dessus de la boucle.
const CIME = 262;
const DROITE: [number, number][] = [[196, SOL], [214, 172], [230, 132], [244, 104], [252, 88], [CIME, 62], [272, 88], [282, 104], [300, 140], [318, 180], [334, SOL]];
// Où passe une route : à la fraction u de la largeur de la montagne, à la hauteur y.
const sur = (pts: [number, number][], chemin: [number, number][]): [number, number][] =>
  chemin.map(([u, y]): [number, number] => {
    const dedans: number[] = [];
    for (let x = 0; x <= 360; x += 0.5) if (dansPoly(x, y, pts)) dedans.push(x);
    const [a, b] = [dedans[0], dedans[dedans.length - 1]];
    return [a + u * (b - a), y];
  });

export const dessin: Dessin = (P) => {
  // Le décor : le sol, et le niveau du col, en pointillé pâle.
  P.ligne(10, SOL, 350, SOL, { pas: 3.4, r: 0.6, c: "pale" });
  P.ligne(SELLE, Y_COL, 346, Y_COL, { pas: 4.5, r: 0.55, c: "pale" });

  // Les deux montagnes.
  P.etape("souffle");
  aplat(P, GAUCHE, "encre", { fond: 0.08, bord: 2.5 });
  P.etape("souffle");
  aplat(P, DROITE, "gris", { fond: 0.08, bord: 2.5 });

  // À droite, la route monte en lacets, fait le tour de la cime, et redescend.
  P.etape("goutte");
  P.trace([...sur(DROITE, [[0.14, 206], [0.46, 186], [0.2, 166], [0.46, 142], [0.28, 116]]), [CIME - 14, Y_BOUCLE]], { pas: 1.6, r: 0.75, c: "gris", t0: 0, t1: 0.2 });
  // La boucle autour de la cime : on n'en voit que le devant.
  for (let a = 0; a < 2 * Math.PI; a += 0.07) {
    const devant = a <= Math.PI;
    if (devant || Math.round(a / 0.07) % 2) P.point(CIME - 14 * Math.cos(a), Y_BOUCLE + 4 * Math.sin(a), devant ? 0.85 : 0.55, "gris", 0.2 + 0.1 * (a / Math.PI));
  }
  P.trace([[CIME + 14, Y_BOUCLE], ...sur(DROITE, [[0.74, 116], [0.56, 142], [0.82, 166], [0.56, 186], [0.86, 206]])], { pas: 1.6, r: 0.75, c: "gris", t0: 0.3, t1: 0.45 });
  P.texte(286, Y_BOUCLE - 8, "2 802 m", { police: "sans", gras: true, taille: 13, aligne: "left", c: "gris" });

  // La réponse : la route passe par la selle, d'une vallée à l'autre.
  P.etape("carillon");
  P.trace(
    [
      ...sur(GAUCHE, [[0.12, 206], [0.4, 186], [0.16, 168], [0.4, 146], [0.3, 122]]),
      [SELLE, Y_COL + 1],
      ...sur(GAUCHE, [[0.66, 122], [0.56, 146], [0.82, 168], [0.58, 186], [0.88, 206]]),
    ],
    { pas: 1.4, r: 0.95, c: "rose", t0: 0, t1: 0.35 },
  );
  P.point(SELLE, Y_COL + 1, 2.2, "rose", 0.18);
  P.ligne(SELLE, Y_COL - 6, SELLE, 34, { pas: 2.4, r: 0.6, c: "rose", t0: 0.2, t1: 0.3 });
  P.texte(SELLE, 24, "2 764 m", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Une lueur passe sur la route du col, d'une vallée à l'autre.
export const vie: Vie = vies.vague({ filtre: (p) => p.c === "rose" && p.y > 40, v: 55, ampl: 0.9, large: 120, long: 220 });
