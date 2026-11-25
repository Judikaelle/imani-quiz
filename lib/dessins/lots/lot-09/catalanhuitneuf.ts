/* 5b2e8b46-d539-468e-8d2e-ade1f25d2bcb — Démontrée par Preda Mihăilescu en 2002, quelle conjecture de 1844 affirme que 8 et 9 sont les seules puissances parfaites consécutives ? → La conjecture de Catalan. Un cube de 2 × 2 × 2 = 8 billes, puis un carré de 3 × 3 = 9 billes : la neuvième, en rose, est la seule de plus — 3² − 2³ = 1. */
import { proche, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "catalanhuitneuf";

const B = 7.5;
// Le cube : ses huit sommets en perspective cavalière (face avant, puis face arrière décalée).
const A = 58, DX = 30, DY = -26, CX0 = 44, CY0 = 92;
const CUBE: [number, number][] = [];
for (const z of [1, 0]) for (const y of [0, 1]) for (const x of [0, 1]) CUBE.push([CX0 + x * A + z * DX, CY0 + y * A + z * DY + 26]);
const ARETES = [[0, 1], [2, 3], [0, 2], [1, 3], [4, 5], [6, 7], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
// Le carré : trois rangées de trois.
const S = 42, SX0 = 220, SY0 = 76;
const CARRE: [number, number][] = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) CARRE.push([SX0 + c * S, SY0 + r * S]);

export const dessin: Dessin = (P) => {
  // Le décor : les arêtes du cube et le contour du carré, pâles.
  for (const [a, b] of ARETES) P.ligne(CUBE[a][0], CUBE[a][1], CUBE[b][0], CUBE[b][1], { pas: 3.2, r: 0.6, c: "pale" });
  P.trace([[SX0 - 21, SY0 - 21], [SX0 + 2 * S + 21, SY0 - 21], [SX0 + 2 * S + 21, SY0 + 2 * S + 21], [SX0 - 21, SY0 + 2 * S + 21]], { ferme: true, pas: 3.2, r: 0.6, c: "pale" });
  // Huit billes au cube (l'arrière d'abord) : 2 × 2 × 2.
  [4, 5, 6, 7, 0, 1, 2, 3].forEach((k) => {
    P.etape("tic");
    P.bille(CUBE[k][0], CUBE[k][1], B, "encre", 0);
  });
  P.texte(110, 216, "2³ = 8", { police: "titre", taille: 22, c: "encre", gras: true });
  // Neuf billes au carré : 3 × 3. La neuvième, celle de plus, au carillon.
  CARRE.forEach(([x, y], k) => {
    P.etape(k === 8 ? "carillon" : "tic");
    P.bille(x, y, B, k === 8 ? "rose" : "encre", 0);
    if (k === 8) P.texte(SX0 + S, 216, "3² = 9", { police: "titre", taille: 22, c: "rose", gras: true });
  });
};

// Les billes s'allument une à une, en comptant : huit au cube, neuf au carré ; la bille de plus bat.
const BILLES = [...CUBE, ...CARRE];
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", vies.respire(CARRE[8][0], CARRE[8][1], { ampl: 0.12, v: 3 })],
  [(p) => p.c === "encre", (p, _i, t) => {
    const k = proche(p.x, p.y, BILLES);
    const tour = Math.floor(t * 2.2) % 17;
    return [0, 0, k === tour ? 1.5 : 1, 1];
  }],
);
