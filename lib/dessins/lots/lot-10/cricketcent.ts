/* 30ab4a41-abe1-47a3-b180-64871820a46f — Quel joueur de cricket est le seul de l'histoire à avoir marqué 100 centuries (au moins 100 courses en une seule manche) en matchs internationaux ? → Sachin Tendulkar. Un guichet et sa batte, puis cent balles comptées une à une sur dix rangées : cinquante et une en Test, quarante-neuf en ODI, la centième au carillon. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "cricketcent";

const X0 = 118, DX = 17, Y0 = 32, DY = 19.4;
const BALLES: [number, number][] = Array.from({ length: 100 }, (_, k): [number, number] => [X0 + (k % 10) * DX, Y0 + Math.floor(k / 10) * DY]);
const TEST = 51;
// La batte, penchée devant le guichet : le manche en haut, la lame en dessous.
const H = [98, 26], T = [60, 210], L = Math.hypot(T[0] - H[0], T[1] - H[1]);
const [UX, UY] = [(T[0] - H[0]) / L, (T[1] - H[1]) / L];
const MANCHE = 56, DEMI = 12.5;
const local = (x: number, y: number) => [(x - H[0]) * UX + (y - H[1]) * UY, -(x - H[0]) * UY + (y - H[1]) * UX];
const LAME = (x: number, y: number) => {
  const [u, v] = local(x, y);
  if (u < 0 || u > L) return false;
  if (u < MANCHE) return Math.abs(v) <= 3.6;
  if (u < MANCHE + 8) return Math.abs(v) <= 3.6 + ((u - MANCHE) / 8) * (DEMI - 3.6);
  if (u > L - 6) return Math.abs(v) <= DEMI * Math.sqrt(1 - ((u - (L - 6)) / 6) ** 2);
  return Math.abs(v) <= DEMI;
};
const SOL = 214, PIQUETS = [32, 46, 60];

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(20, SOL + 3, 104, SOL + 3, { pas: 3.4, r: 0.6, c: "pale" });
  // Le guichet : trois piquets et leurs deux témoins.
  P.etape("goutte");
  for (const x of PIQUETS) P.ligne(x, SOL, x, 112, { pas: 1.8, r: 0.85, c: "gris", t0: 0, t1: 0.15 });
  for (const [a, b] of [[PIQUETS[0], PIQUETS[1]], [PIQUETS[1], PIQUETS[2]]]) P.ligne(a + 1, 108, b - 1, 108, { pas: 1.5, r: 0.85, c: "gris", t0: 0.15 });
  // La batte, devant : ce qu'on regarde d'abord.
  P.etape("souffle");
  P.semer(LAME, [36, H[1] - 2, 106, T[1] + 4], {
    d: 1.35,
    r: 0.7,
    c: "encre",
    proba: (x, y) => (!LAME(x + 2.2, y) || !LAME(x - 2.2, y) || !LAME(x, y + 2.2) || !LAME(x, y - 2.2) ? 1 : local(x, y)[0] < MANCHE ? 0.85 : 0.2),
    t: (x, y) => (0.3 * local(x, y)[0]) / L,
  });
  // Le grip du manche, en spires.
  for (let u = 6; u < MANCHE - 4; u += 5) P.ligne(H[0] + u * UX - 4 * UY, H[1] + u * UY + 4 * UX, H[0] + (u + 2.5) * UX + 4 * UY, H[1] + (u + 2.5) * UY - 4 * UX, { pas: 1.3, r: 0.55, c: "encre" });
  // Cent centuries, une par une : 51 en Test, 49 en ODI.
  BALLES.forEach(([x, y], k) => {
    P.etape(k === 99 ? "carillon" : "tic");
    const c = k < TEST ? "encre" : "rose";
    P.disque(x, y, 5.2, { d: 1.45, r: 0.6, c, t0: 0, t1: 0.04 });
    P.cercle(x, y, 5.6, { pas: 1.5, r: 0.65, c, t0: 0, t1: 0.04 });
    if (k === TEST - 1) P.texte(X0 + 10 * DX + 2, Y0 + 2 * DY, "51 Test", { aligne: "left", police: "sans", gras: true, taille: 15, c: "encre" });
    if (k === 99) P.texte(X0 + 10 * DX + 2, Y0 + 7.5 * DY, "49 ODI", { aligne: "left", police: "sans", gras: true, taille: 15, c: "rose" });
  });
};

// La batte se balance depuis son manche, devant le guichet ; les cent balles s'allument tour à tour.
export const vie: Vie = vies.selon(
  [(p) => p.e === 2, vies.balance(H[0], H[1], { ampl: 0.05, v: 1.4 })],
  [(p) => p.e > 2, vies.tour(BALLES, { v: 9, ampl: 1.6 })],
);
