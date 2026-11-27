/* 206d1f2b-fa26-44ac-8c40-bea981329c7c — Atteignant 8 376 mètres dans la fosse de Milwaukee, quelle fosse océanique est la plus profonde de l'océan Atlantique ? → Fosse de Porto Rico. Une coupe du nord vers le sud : le fond de l'Atlantique plonge dans la fosse au pied de Porto Rico, un croiseur à la surface la sonde, et la ligne touche le fond à 8 376 m. */
import { dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "fosseportorico";

// L'échelle verticale : la surface en y = 56, le fond de la fosse 150 px plus bas.
const SURFACE = 56, FOND = SURFACE + 150;
const XF = 160;
// Le fond, du nord (à gauche) vers le sud : la plaine, la fosse, la pente de l'île.
const PROFIL: [number, number][] = [
  [16, 150], [70, 152], [110, 157], [134, 170], [150, 190], [XF, FOND], [170, 192], [188, 160],
  [212, 118], [236, 84], [256, SURFACE + 2],
];
// Porto Rico en coupe : de la côte nord à la côte sud.
const ILE: [number, number][] = [[256, SURFACE + 2], [266, 47], [282, 40], [300, 37], [316, 41], [332, 49], [344, SURFACE + 2]];
const yDuFond = (x: number) => {
  const tout = [...PROFIL, ...ILE];
  for (let k = 1; k < tout.length; k++) {
    const [a, b] = [tout[k - 1], tout[k]];
    if (x >= a[0] && x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
  }
  return tout[tout.length - 1][1];
};

export const dessin: Dessin = (P) => {
  // Le décor : la surface de la mer.
  P.ligne(16, SURFACE, 256, SURFACE, { pas: 3.2, r: 0.6, c: "bleu" });
  P.ligne(344, SURFACE, 348, SURFACE, { pas: 3.2, r: 0.6, c: "bleu" });
  // L'océan : de plus en plus sombre en descendant.
  P.etape("souffle");
  P.semer((x, y) => x < 256 && y > SURFACE + 3 && y < yDuFond(x) - 2.5, [16, SURFACE, 256, FOND], {
    d: 3.2,
    r: (_x, y) => 0.5 + (0.35 * (y - SURFACE)) / 150,
    c: "bleu",
    proba: (_x, y) => 0.08 + (0.5 * (y - SURFACE)) / 150,
    t: (_x, y) => (0.35 * (y - SURFACE)) / 150,
  });
  // Le fond de l'océan : serré sur sa ligne, il s'efface vers le bas.
  P.etape("souffle");
  P.trace(PROFIL, { pas: 1.5, r: 0.95, c: "encre", t0: 0, t1: 0.35 });
  P.semer((x, y) => x <= 256 && y > yDuFond(x) + 1.5 && y < yDuFond(x) + 40, [16, 80, 256, 236], {
    d: 1.8,
    r: (x, y) => 0.9 - 0.012 * (y - yDuFond(x)),
    c: "gris",
    proba: (x, y) => Math.exp(-(y - yDuFond(x)) / 11),
    t: (x) => (0.35 * (x - 16)) / 240,
  });
  // Porto Rico, qui sort de l'eau.
  P.etape("goutte");
  P.trace(ILE, { pas: 1.4, r: 0.95, c: "vert", t0: 0, t1: 0.2 });
  P.semer((x, y) => x > 256 && x < 344 && y > yDuFond(x) + 1.5 && y < SURFACE, [256, 36, 344, SURFACE], { d: 1.6, r: 0.7, c: "vert", proba: () => 0.45 });
  P.semer((x, y) => x > 256 && x < 348 && y >= SURFACE && y < SURFACE + 40, [256, SURFACE, 348, SURFACE + 40], {
    d: 1.8,
    r: (_x, y) => 0.9 - 0.012 * (y - SURFACE),
    c: "gris",
    proba: (_x, y) => Math.exp(-(y - SURFACE) / 11),
  });
  P.texte(300, 24, "Porto Rico", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Le croiseur qui la sonda.
  P.etape("goutte");
  P.semer((x, y) => {
    const u = (y - (SURFACE - 6)) / 6;
    return u >= 0 && u <= 1 && x > XF - 22 + 4 * u && x < XF + 24 - 6 * u;
  }, [XF - 23, SURFACE - 7, XF + 25, SURFACE], { d: 1, r: 0.7, c: "encre" });
  P.semer((x, y) => (x > XF - 10 && x < XF + 8 && y > SURFACE - 11 && y <= SURFACE - 6) || (x > XF - 4 && x < XF + 2 && y > SURFACE - 15 && y <= SURFACE - 11), [XF - 10, SURFACE - 15, XF + 8, SURFACE - 6], { d: 1, r: 0.65, c: "encre" });
  for (const x of [XF - 8, XF + 5]) P.ligne(x, SURFACE - 11, x, SURFACE - 17, { pas: 1.2, r: 0.8, c: "encre" });
  // La ligne de sonde descend.
  P.etape("tic");
  for (let y = SURFACE + 2; y < FOND - 3; y += 3.2) P.point(XF, y, 0.6, "encre", (0.4 * (y - SURFACE)) / (FOND - SURFACE));
  // Elle touche le fond : 8 376 m.
  P.etape("carillon");
  P.disque(XF, FOND - 1, 3.4, { d: 0.9, r: 0.6, c: "rose" });
  P.ligne(90, FOND, XF - 7, FOND, { pas: 3, r: 0.75, c: "rose" });
  P.texte(86, FOND, "8 376 m", { police: "titre", taille: 17, c: "rose", aligne: "right" });
};

// Le croiseur roule sur la houle, sa ligne avec lui ; la surface ondule ; le fond touché bat.
const PIVOT: [number, number] = [XF, SURFACE];
export const vie: Vie = vies.selon(
  [(p) => p.e === 4 || p.e === 5, vies.balance(PIVOT[0], PIVOT[1], { ampl: 0.03, v: 1.4 })],
  [(p) => p.e === 0, vies.flotte({ ampl: 0.8, v: 1.6, onde: 0.08 })],
  [(p) => p.e === 6 && dist(p.x, p.y, XF, FOND - 1) < 5, vies.respire(XF, FOND - 1, { ampl: 0.25, v: 3 })],
);
