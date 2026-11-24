/* d712b74d-ed38-4e20-98f6-e9d56f8a7a24 — Quelle molécule porte l'information génétique dans les cellules ? → L'ADN. Une double hélice s'ouvre comme une fermeture éclair, et chacun de ses deux brins reçoit un brin neuf, en rose : deux hélices là où il y en avait une. */
import type { Pinceau } from "@/lib/dessins/planche";
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "adnhelice";

const CY = 120, A = 20, K = (2 * Math.PI) / 64, FOURCHE = 150, X0 = 22;
const A2 = 14, L2 = 150;
type Axe = { o: [number, number]; d: [number, number]; n: [number, number] };
const axe = (o: [number, number], fin: [number, number], haut: boolean): Axe => {
  const l = Math.hypot(fin[0] - o[0], fin[1] - o[1]);
  const d: [number, number] = [(fin[0] - o[0]) / l, (fin[1] - o[1]) / l];
  return { o, d, n: haut ? [d[1], -d[0]] : [-d[1], d[0]] };
};
const HAUT = axe([192, 94], [342, 50], true);
const BAS = axe([192, 146], [342, 190], false);
// Un point d'une hélice fille : côté +1 (le vieux brin, dehors) ou −1 (le brin neuf, dedans).
const fille = ({ o, d, n }: Axe, s: number, cote: number): [number, number] => {
  const h = cote * A2 * Math.cos(K * s);
  return [o[0] + s * d[0] + h * n[0], o[1] + s * d[1] + h * n[1]];
};
// Le rayon d'un point selon qu'il passe devant ou derrière.
const rayon = (devant: number) => 0.75 + 0.45 * (devant + 1);

function brinFille(P: Pinceau, ax: Axe, cote: number, c: "encre" | "rose") {
  for (let s = 0; s <= L2; s += 1.6) {
    const [x, y] = fille(ax, s, cote);
    P.point(x, y, rayon(cote * Math.sin(K * s)), c, (0.3 * s) / L2);
  }
}
function barreaux(P: Pinceau, ax: Axe) {
  for (let s = 6; s <= L2; s += 8) {
    const [x1, y1] = fille(ax, s, 1);
    const [x2, y2] = fille(ax, s, -1);
    P.ligne(x1, y1, x2, y2, { pas: 2.6, r: 0.55, c: "gris", t0: (0.3 * s) / L2 });
  }
}

export const dessin: Dessin = (P) => {
  // La double hélice : deux brins, et les barreaux qui les tiennent.
  P.etape("souffle");
  for (let x = X0; x <= FOURCHE; x += 1.4) {
    const u = K * (x - FOURCHE);
    P.point(x, CY - A * Math.cos(u), rayon(Math.sin(u)), "encre", (0.3 * (x - X0)) / (FOURCHE - X0));
    P.point(x, CY + A * Math.cos(u), rayon(-Math.sin(u)), "encre", (0.3 * (x - X0)) / (FOURCHE - X0));
  }
  for (let x = X0 + 4; x < FOURCHE; x += 8) {
    const h = A * Math.cos(K * (x - FOURCHE));
    if (Math.abs(h) > 3) P.ligne(x, CY - h, x, CY + h, { pas: 2.6, r: 0.55, c: "gris", t0: (0.3 * (x - X0)) / (FOURCHE - X0) });
  }
  // Elle s'ouvre : chaque vieux brin part de son côté.
  P.etape("goutte");
  P.trace([[FOURCHE, CY - A], fille(HAUT, 0, 1)], { pas: 1.6, r: 1.2, c: "encre", t0: 0, t1: 0.1 });
  P.trace([[FOURCHE, CY + A], fille(BAS, 0, 1)], { pas: 1.6, r: 1.2, c: "encre", t0: 0, t1: 0.1 });
  brinFille(P, HAUT, 1, "encre");
  brinFille(P, BAS, 1, "encre");
  // Chacun reçoit un brin neuf, qui le recopie.
  P.etape("goutte");
  brinFille(P, HAUT, -1, "rose");
  barreaux(P, HAUT);
  P.etape("carillon");
  brinFille(P, BAS, -1, "rose");
  barreaux(P, BAS);
  P.texte(86, 172, "ADN", { police: "titre", taille: 26, c: "rose" });
};

// Les deux copies s'écartent un peu de la fourche et reviennent ; une vague court le long de l'hélice mère.
export const vie: Vie = vies.selon(
  [(p) => p.e === 1, vies.vague({ v: 60, long: 160, ampl: 0.5, large: 120 })],
  [(p) => p.e >= 2 && p.y < CY, vies.balance(FOURCHE, CY, { ampl: -0.035, v: 1.1 })],
  [(p) => p.e >= 2 && p.y >= CY, vies.balance(FOURCHE, CY, { ampl: 0.035, v: 1.1 })],
);
