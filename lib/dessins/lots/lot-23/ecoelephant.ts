/* 3d6df854-e064-4053-927a-fba096ee6e3f — Comment appelle-t-on la représentation graphique, élaborée par Branko Milanovic et Christoph Lakner, qui montre la croissance des revenus par tranche de la distribution mondiale entre 1988 et 2008 ? → La courbe de l'éléphant. La courbe se trace des plus pauvres aux plus riches — elle monte jusqu'à la tête (l'Asie), plonge, puis se relève pour le 1 % du sommet — et l'éléphant apparaît dessous. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "ecoelephant";

// La silhouette de la courbe, sans chiffre : (centile, croissance relative).
const CLES: [number, number][] = [
  [0, 22], [5, 28], [10, 37], [20, 45], [30, 55], [40, 65], [50, 75], [57, 80], [63, 76],
  [68, 62], [73, 40], [78, 16], [82, 5], [86, 6], [90, 17], [95, 37], [100, 66],
];
// Catmull-Rom sur les clés : une courbe lisse.
const g = (p: number) => {
  let k = 0;
  while (k < CLES.length - 2 && CLES[k + 1][0] < p) k++;
  const [p1, a] = CLES[k], [p2, b] = CLES[k + 1];
  const a0 = CLES[Math.max(0, k - 1)][1], b1 = CLES[Math.min(CLES.length - 1, k + 2)][1];
  const u = (p - p1) / (p2 - p1);
  return 0.5 * (2 * a + (-a0 + b) * u + (2 * a0 - 5 * a + 4 * b - b1) * u * u + (-a0 + 3 * a - 3 * b + b1) * u * u * u);
};
const X = (p: number) => 36 + p * 2.9;
const P_DE = (x: number) => (x - 36) / 2.9;
const Y = (p: number) => 184 - g(p) * 1.5;
const SOL = 214;
// L'épaisseur de la trompe, qui s'affine vers le bout.
const trompe = (p: number) => 24 - 16 * Math.max(0, Math.min(1, (p - 64) / 36));
const lisse = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
// Le dessous du corps : le ventre, puis le menton qui rejoint la trompe.
const dessous = (p: number) => {
  const ventre = 166 - 6 * Math.sin((Math.PI * Math.max(0, Math.min(56, p))) / 56);
  return ventre + (Y(p) + trompe(p) - ventre) * lisse((p - 56) / 12);
};
const corps = (x: number, y: number) => {
  const p = P_DE(x);
  return p >= 1.5 && p <= 100 && y >= Y(p) && y <= dessous(p);
};
// Quatre pattes, deux derrière, deux devant.
const PATTES = [9, 20, 45, 55];
const patte = (x: number, y: number) => PATTES.some((p) => Math.abs(x - X(p)) <= 7 - (y > SOL - 6 ? -1 : 0)) && y >= 150 && y <= SOL;
const silhouette = (x: number, y: number) => corps(x, y) || (patte(x, y) && y >= dessous(P_DE(x)) - 4);
// L'oreille, sous la tête.
const OX = X(50), OY = Y(50) + 46, ORX = 17, ORY = 27;
const oreille = (x: number, y: number) => ((x - OX) / ORX) ** 2 + ((y - OY) / ORY) ** 2 <= 1;

const courbe = (P: Parameters<Dessin>[0], p0: number, p1: number) => {
  const pts: [number, number][] = [];
  for (let p = p0; p <= p1 + 1e-9; p += 0.25) pts.push([X(p), Y(p)]);
  P.trace(pts, { pas: 1.9, r: 1.25, c: "encre", t0: 0, t1: 0.35 });
};

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(24, SOL + 2, 336, SOL + 2, { pas: 3.4, r: 0.6, c: "pale" });
  // Des plus pauvres jusqu'au milieu : ça monte, jusqu'à la tête — l'Asie.
  P.etape("souffle");
  courbe(P, 0, 58);
  P.texte(X(57), Y(57) - 16, "Asie", { police: "sans", gras: true, taille: 15, c: "encre" });
  // Les classes moyennes des pays riches : la trompe plonge.
  P.etape("faux");
  courbe(P, 58, 83);
  // Le 1 % du sommet : elle se relève.
  P.etape("goutte");
  courbe(P, 83, 100);
  P.texte(X(100) - 4, Y(100) - 16, "1 %", { police: "sans", gras: true, taille: 15, c: "encre" });
  // Et l'éléphant apparaît dessous.
  P.etape("carillon");
  const bord = (x: number, y: number) => !silhouette(x + 2.2, y) || !silhouette(x - 2.2, y) || !silhouette(x, y + 2.2) || !silhouette(x, y - 2.2);
  P.semer(silhouette, [30, 50, 336, SOL], {
    d: 1.5,
    r: (x, y) => (bord(x, y) ? 0.8 : 0.65),
    c: "rose",
    proba: (x, y) => (bord(x, y) ? 1 : 0.22),
    t: (x) => (0.3 * (x - 30)) / 300,
  });
  P.semer(oreille, [OX - ORX, OY - ORY, OX + ORX, OY + ORY], {
    d: 1.4,
    r: 0.7,
    c: "gris",
    proba: (x, y) => (((x - OX) / ORX) ** 2 + ((y - OY) / ORY) ** 2 > 0.72 ? 1 : 0.3),
    t: () => 0.3,
  });
  P.disque(X(61), Y(61) + 13, 2.4, { d: 0.9, r: 0.8, c: "encre", t: () => 0.32 });
  // La queue.
  P.trace([[X(1.5), Y(1.5) + 6], [X(0) - 3, Y(0) + 18], [X(0) - 5, Y(0) + 30]], { pas: 1.6, r: 0.7, c: "rose", t0: 0, t1: 0.1 });
};

// La trompe se balance, immobile à sa base ; la queue bat, immobile à la croupe.
const XT = X(64), LT = X(100) - X(64), XQ = X(1.5);
export const vie: Vie = (p, _i, t) => {
  const u = Math.max(0, (p.x - XT) / LT);
  const q = Math.max(0, Math.min(1, (XQ - p.x) / 9));
  return [2.5 * q * Math.sin(t * 2.6), -2.4 * u * u * Math.sin(t * 1.4), 1, 1];
};
