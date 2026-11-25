/* 6f724925-8e2f-4056-acc1-ce6b5bb0ba02 — Dans quel compartiment de la cellule se déroule la glycolyse, première étape de la dégradation du glucose ? → Dans le cytoplasme. Dans le liquide d'une cellule, loin de la mitochondrie qui attend à côté, l'anneau du glucose se coupe en deux moitiés : c'est là, dans le cytoplasme, que la glycolyse a lieu. */
import { distSeg, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "bioglycolyse";

type Pts = [number, number][];
const CX = 180, CY = 118, RX = 158, RY = 100;
const dansCellule = (x: number, y: number) => ((x - CX) / RX) ** 2 + ((y - CY) / RY) ** 2 <= 1;
const ellipse = (cx: number, cy: number, rx: number, ry: number, n = 140): Pts =>
  Array.from({ length: n }, (_, k): [number, number] => [cx + rx * Math.cos((2 * Math.PI * k) / n), cy + ry * Math.sin((2 * Math.PI * k) / n)]);
// La mitochondrie, à droite.
const MX = 258, MY = 114, ML = 36, MW = 22;
// L'anneau du glucose : six sommets ; il se coupe en une moitié du haut et une du bas.
const G: [number, number] = [84, 118];
const ANNEAU: Pts = Array.from({ length: 6 }, (_, k): [number, number] => {
  const a = Math.PI / 6 + (k * Math.PI) / 3;
  return [G[0] + 20 * Math.cos(a), G[1] + 20 * Math.sin(a)];
});
const HAUT = [3, 4, 5], BAS = [0, 1, 2];
const MOITIES: [number[], number, number][] = [[HAUT, 92, -26], [BAS, 92, 30]];

/** Une chaîne de billes liées, ouverte ou fermée. */
function chaine(P: Pinceau, pts: Pts, c: Couleur, ferme: boolean) {
  const n = ferme ? pts.length : pts.length - 1;
  for (let k = 0; k < n; k++) {
    const [a, b] = [pts[k], pts[(k + 1) % pts.length]];
    P.ligne(a[0], a[1], b[0], b[1], { pas: 1.6, r: 0.75, c, t0: 0.05 + 0.03 * k });
  }
  pts.forEach(([x, y], k) => P.bille(x, y, 5.2, c, 0.03 * k));
}

export const dessin: Dessin = (P) => {
  // Le décor : le liquide de la cellule, clairsemé.
  P.semer(dansCellule, [CX - RX, CY - RY, CX + RX, CY + RY], { d: 6, r: 0.55, c: "pale", proba: () => 0.6 });
  // La membrane.
  P.etape("souffle");
  P.trace(ellipse(CX, CY, RX, RY), { ferme: true, pas: 1.5, r: 0.95, c: "encre", t0: 0, t1: 0.3 });
  P.trace(ellipse(CX, CY, RX - 3.5, RY - 3.5), { ferme: true, pas: 2.4, r: 0.6, c: "encre", t0: 0, t1: 0.3 });
  // La mitochondrie, à côté : ce n'est pas chez elle que ça se passe.
  P.etape("goutte");
  const [a, b]: Pts = [[MX - ML + MW, MY], [MX + ML - MW, MY]];
  P.semer((x, y) => distSeg(x, y, a, b) <= MW, [MX - ML, MY - MW, MX + ML, MY + MW], {
    d: 1.2,
    r: 0.7,
    c: "gris",
    proba: (x, y) => (distSeg(x, y, a, b) > MW - 2.4 ? 1 : 0.1),
  });
  for (let k = 0; k < 5; k++) {
    const [fx, sg] = [MX - 22 + k * 11, k % 2 ? 1 : -1];
    P.ligne(fx, MY + sg * (MW - 1.5), fx, MY - sg * 4, { pas: 1.2, r: 0.7, c: "gris" });
  }
  P.texte(MX, MY + MW + 16, "mitochondrie", { police: "sans", gras: true, taille: 13, c: "gris" });
  // Le glucose, dans le liquide.
  P.etape("goutte");
  chaine(P, ANNEAU, "encre", true);
  // Il se coupe…
  P.etape("goutte");
  P.ligne(G[0] + 30, G[1], G[0] + 62, G[1], { pas: 2.6, r: 0.85, c: "gris" });
  for (const s of [-1, 1]) P.ligne(G[0] + 64, G[1], G[0] + 58, G[1] + 5 * s, { pas: 1.6, r: 0.85, c: "gris" });
  // …en deux moitiés, là, dans le cytoplasme.
  P.etape("carillon");
  for (const [ks, dx, dy] of MOITIES) chaine(P, ks.map((k): [number, number] => [ANNEAU[k][0] + dx, ANNEAU[k][1] + dy]), "rose", false);
  P.texte(160, 191, "cytoplasme", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Le liquide ondule ; les deux moitiés s'écartent et se rapprochent, chacune d'un bloc.
export const vie: Vie = vies.selon(
  [(p) => p.e === 5 && p.y < G[1], (_p, _i, t) => [0, -1.8 * (0.5 + 0.5 * Math.sin(t * 1.6)), 1, 1]],
  [(p) => p.e === 5, (_p, _i, t) => [0, 1.8 * (0.5 + 0.5 * Math.sin(t * 1.6)), 1, 1]],
  [(p) => p.e === 0, vies.flotte({ ampl: 1.2, v: 0.9, onde: 0.05 })],
);
