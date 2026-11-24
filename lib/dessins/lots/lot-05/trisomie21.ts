/* 1a3d3fca-39f2-4429-a141-a6f261e822bd — Le syndrome de Down est dû à un chromosome surnuméraire sur quelle paire ? → La 21e paire de chromosomes. Les 23 paires de chromosomes rangées par numéro ; à la 21e, un troisième chromosome s'ajoute. */
import { forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "trisomie21";

// Trois rangées, comme un caryotype : 8, 8 et 7 paires.
const RANGEES = [
  { y: 46, de: 1, a: 8 },
  { y: 118, de: 9, a: 16 },
  { y: 190, de: 17, a: 23 },
];
const PLACE: Record<number, [number, number, number]> = {}; // n° → x, y (centre), longueur
for (const { y, de, a } of RANGEES) {
  const n = a - de + 1;
  for (let k = 0; k < n; k++) {
    const no = de + k;
    PLACE[no] = [36 + k * 41 + (8 - n) * 20.5, y, 46 - (no - 1) * 1.3];
  }
}

/** Un chromosome : un bâtonnet pincé à son centromère. */
function chromosome(P: Pinceau, x: number, y: number, L: number, c: Couleur, r = 0.62) {
  const haut = y - L / 2;
  const centro = haut + L * 0.36;
  const dedans = (px: number, py: number) => {
    if (py < haut || py > haut + L) return false;
    const bout = Math.min(py - haut, haut + L - py);
    const l = Math.min(2.8, 1 + bout * 0.9) - 1.4 * Math.exp(-(((py - centro) / 2.4) ** 2));
    return Math.abs(px - x) < l;
  };
  forme(P, dedans, [x - 4, haut - 1, x + 4, haut + L + 1], c, { d: 0.9, r, fond: 0.7, e: 1.2, t: (_px, py) => (0.12 * (py - haut)) / L });
}

export const dessin: Dessin = (P) => {
  // Le décor : la ligne sous chaque rangée.
  for (const { y, de, a } of RANGEES) {
    const [x0] = PLACE[de];
    const [x1] = PLACE[a];
    P.ligne(x0 - 14, y + 30, x1 + 14, y + 30, { pas: 3.2, r: 0.5, c: "pale" });
  }
  // Les 23 paires, une par une : deux exemplaires de chaque chromosome.
  for (let no = 1; no <= 23; no++) {
    P.etape(no === 21 ? "goutte" : "tic");
    const [x, y, L] = PLACE[no];
    const ecart = no === 21 ? 9 : 4.5;
    chromosome(P, x - ecart, y, L, "encre");
    chromosome(P, no === 21 ? x : x + ecart, y, L, "encre");
    if (no !== 21) P.texte(x, y + 40, String(no), { police: "sans", taille: 10, c: "gris" });
  }
  // Le troisième exemplaire du chromosome 21.
  P.etape("carillon");
  const [x, y, L] = PLACE[21];
  chromosome(P, x + 9, y, L, "rose", 0.8);
  P.texte(x, y + 40, "21", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Le chromosome de trop se balance, pivot à son pied ; les autres restent posés.
export const vie: Vie = vies.balance(PLACE[21][0] + 9, PLACE[21][1] + PLACE[21][2] / 2, { filtre: (p) => p.c === "rose", ampl: 0.12, v: 1.8 });
