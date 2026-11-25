/* b716d630-74c9-4339-8714-ff6983066f29 — Quelle est la principale différence de reproduction entre les marsupiaux et les mammifères placentaires ? → Les marsupiaux naissent très immatures et finissent de se développer accrochés à une mamelle. Deux barres de cent points, le développement entier : le placentaire naît au 56e, le marsupial dès le 12e — tout le reste se fait dehors. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "marsupialnaissance";
// Cent points par barre : 25 colonnes de 4, remplies colonne par colonne.
const X0 = 52, DX = 10.6, DY = 8.5;
const YPLAC = 78, YMARS = 172;
const place = (k: number, y0: number): [number, number] => [X0 + Math.floor(k / 4) * DX, y0 + (k % 4) * DY];
const naissance = (P: Parameters<Dessin>[0], n: number, y0: number, c: "encre" | "rose") => {
  const x = X0 + (n / 4 - 0.5) * DX;
  P.ligne(x, y0 - 8, x, y0 + 3 * DY + 8, { pas: 2, r: 0.8, c });
};
export const dessin: Dessin = (P) => {
  // Le décor : les deux développements entiers, cent points chacun.
  for (const y0 of [YPLAC, YMARS]) for (let k = 0; k < 100; k++) P.point(...place(k, y0), 1.3, "pale");
  // Le placentaire : 56 % du développement avant de naître.
  P.etape("souffle");
  for (let k = 0; k < 56; k++) P.point(...place(k, YPLAC), 2.6, "encre", 0.005 * k);
  naissance(P, 56, YPLAC, "encre");
  P.texte(X0 - 4, YPLAC - 22, "placentaire : 56 %", { aligne: "left", police: "sans", gras: true, taille: 15, c: "encre" });
  // Le marsupial : 12 % seulement, puis tout le reste accroché à la mamelle.
  P.etape("carillon");
  for (let k = 0; k < 12; k++) P.point(...place(k, YMARS), 2.6, "rose", 0.01 * k);
  naissance(P, 12, YMARS, "rose");
  P.texte(X0 - 4, YMARS - 22, "marsupial : 12 %", { aligne: "left", police: "sans", gras: true, taille: 15, c: "rose" });
};
// Le développement avance : une vague parcourt chaque barre de gauche à droite.
export const vie: Vie = vies.vague({ filtre: (p) => p.r > 1, v: 70, ampl: 0.6, large: 70 });
