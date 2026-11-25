/* c40bab00-778b-415e-9795-97292ccabd7f — Quel théorème de probabilités énonce que la somme d'un grand nombre de variables aléatoires indépendantes, de même loi et de variance finie, tend à suivre une loi normale, quelle que soit cette loi ? → Le théorème central limite. Une planche de Galton : chaque bille additionne dix rebonds au hasard, à gauche ou à droite ; cent quatre-vingt-dix-neuf billes, réparties selon la loi binomiale, s’empilent rang par rang, et leurs tas dessinent la cloche, tracée au carillon. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "tclgalton";
const CX = 180, PAS = 26, HAUT = 10, DY = 10, RANGS = 10;
const FOND = 226, PB = 5, LARGE = 4; // le fond des cases, le pas des billes empilées, et combien par rang
// Les billes réparties selon les dix rebonds : 200 × C(10, k) / 1024, arrondi — 199 en tout.
const BINOME = [1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1];
const TAS = BINOME.map((b) => Math.round((200 * b) / 1024)); // 0 2 9 23 41 49 41 23 9 2 0 → 199
const CASE = (k: number) => CX + (k - 5) * PAS;
// La bille n° j d'une case : quatre par rang, de bas en haut.
const BILLE = (k: number, j: number): [number, number] => [CASE(k) + ((j % LARGE) - 1.5) * PB, FOND - 3 - Math.floor(j / LARGE) * PB];
// Un chemin de bille : dix rebonds tirés au hasard du dessin.
const CHEMIN = [1, -1, 1, 1, -1, 1, -1, -1, 1, -1];
export const dessin: Dessin = (P) => {
  // Le décor : les clous, en triangle, et les cloisons des cases.
  for (let i = 0; i < RANGS; i++) for (let j = 0; j <= i; j++) P.point(CX + (j - i / 2) * PAS, HAUT + 12 + i * DY, 1.3, "gris");
  for (let k = 0; k <= 11; k++) P.ligne(CASE(k) - PAS / 2, FOND - 78, CASE(k) - PAS / 2, FOND, { pas: 3, r: 0.6, c: "pale" });
  P.ligne(CASE(0) - PAS / 2, FOND + 1, CASE(10) + PAS / 2, FOND + 1, { pas: 3, r: 0.6, c: "pale" });
  // Une bille rebondit, dix fois au hasard, jusqu'à sa case.
  P.etape("goutte");
  let x = CX;
  for (let i = 0; i <= RANGS; i++) {
    const y = HAUT + 6 + i * DY;
    if (i < RANGS) {
      // Un rebond : la bille passe au-dessus du clou, puis descend d'un côté.
      const nx = x + (CHEMIN[i] * PAS) / 2;
      for (let u = 0; u < 4; u++) P.point(x + ((nx - x) * u) / 4, y + (DY * u) / 4 - 3 * Math.sin((Math.PI * u) / 4), 1, "encre", (i + u / 4) * 0.03);
      x = nx;
    } else for (let yy = y; yy < FOND - 82; yy += 3) P.point(x, yy, 1, "encre", 0.3 + (yy - y) * 0.002);
  }
  P.bille(x, FOND - 82, 3.2, "encre", 0.34);
  // Les billes s'empilent, rang par rang.
  const rangs = Math.ceil(Math.max(...TAS) / LARGE);
  for (let r = 0; r < rangs; r++) {
    P.etape("tic");
    TAS.forEach((n, k) => {
      for (let j = r * LARGE; j < Math.min(n, r * LARGE + LARGE); j++) P.point(...BILLE(k, j), 1.9, "encre", 0.01 * (j - r * LARGE));
    });
  }
  // La cloche.
  P.etape("carillon");
  const sigma = Math.sqrt(2.5) * PAS;
  const pic = (TAS[5] / LARGE) * PB;
  const pts: [number, number][] = [];
  for (let px = CASE(0) - PAS / 2; px <= CASE(10) + PAS / 2; px += 2) pts.push([px, FOND - 3 - pic * Math.exp(-((px - CX) ** 2) / (2 * sigma * sigma)) - 4]);
  P.trace(pts, { pas: 2.2, r: 1.1, c: "rose", t0: 0, t1: 0.5 });
};
// Le chemin de la bille s'allume de haut en bas ; la cloche luit d'un bout à l'autre.
export const vie: Vie = vies.selon(
  [(p) => p.e === 1, vies.vague({ axe: "y", v: 70, long: 150, ampl: 1.2, large: 40 })],
  [(p) => p.c === "rose", vies.vague({ v: 110, ampl: 0.8, large: 120 })],
);
