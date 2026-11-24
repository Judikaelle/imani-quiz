/* 1592467d-9fe5-41fd-82b3-fd91dfab1bb5 — Quelle loi physique énonce qu'à température constante, la pression et le volume d'un gaz sont inversement proportionnels ? → La loi de Boyle-Mariotte. Trois seringues bouchées, le même gaz poussé dans tout le volume, la moitié, le quart ; sous chacune, P × V en points — seize de large sur deux de haut, puis huit sur quatre, puis quatre sur huit : trente-deux points à chaque fois. */
import { proche, rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "physboyle";
const UNITE = 32, X0 = 66, SX = 8, SY = 5, MOL = 12, H = 12;
// Volume 4, 2, 1 ; pression 1, 2, 4.
const ETATS = [
  { V: 4, Pr: 1, y: 26, grille: [6, 2] },
  { V: 2, Pr: 2, y: 80, grille: [6, 2] },
  { V: 1, Pr: 4, y: 143, grille: [4, 3] },
];
const BAS = (y: number) => y + H;
// Les douze molécules de chaque seringue, en quinconce dans le gaz, sans hasard pour que la vie les retrouve.
const MOLECULES: [number, number][] = ETATS.flatMap(({ V, y, grille: [nc, nr] }) =>
  Array.from({ length: MOL }, (_, j): [number, number] => {
    const c = j % nc, r = Math.floor(j / nc);
    const l = UNITE * V - 6, hh = 2 * H - 6;
    return [X0 + 3 + (l * (c + 0.5 + 0.22 * Math.sin(j * 2.7))) / nc, y - H + 3 + (hh * (r + 0.5 + 0.18 * Math.sin(j * 1.9 + 1))) / nr];
  }),
);
const CENTRES_BARRES = ETATS.map(({ V, Pr, y }): [number, number] => [X0 + (UNITE * V) / 2, BAS(y) + 6 + (SY * (2 * Pr - 1)) / 2]);
export const dessin: Dessin = (P) => {
  ETATS.forEach(({ V, Pr, y }, k) => {
    // La seringue : le bouchon, l'embout, le corps gradué, le piston enfoncé.
    P.etape("souffle");
    const g = X0 + UNITE * V;
    P.trace(rect(X0 - 18, y - 4.5, X0 - 8, y + 4.5), { ferme: true, pas: 1.4, r: 0.75, c: "encre" });
    P.ligne(X0 - 8, y - 3, X0, y - 3, { pas: 1.5, r: 0.7, c: "encre" });
    P.ligne(X0 - 8, y + 3, X0, y + 3, { pas: 1.5, r: 0.7, c: "encre" });
    P.ligne(X0, y - H, X0, y + H, { pas: 1.5, r: 0.8, c: "encre" });
    for (const s of [-1, 1]) P.ligne(X0, y + H * s, X0 + 136, y + H * s, { pas: 1.5, r: 0.8, c: "encre" });
    P.ligne(X0 + 136, y - 16, X0 + 136, y + 16, { pas: 1.5, r: 0.9, c: "encre" });
    for (let x = X0 + 8; x < X0 + 136; x += 8) P.ligne(x, y - H, x, (x - X0) % UNITE ? y - H + 2.5 : y - H + 5, { pas: 1.2, r: 0.45, c: "gris" });
    P.semer(() => true, [g, y - H + 1, g + 6, y + H - 1], { d: 1.1, r: 0.75, c: "encre" });
    for (const s of [-1, 1]) P.ligne(g + 6, y + 2.5 * s, g + 118, y + 2.5 * s, { pas: 1.6, r: 0.6, c: "gris" });
    P.ligne(g + 118, y - 12, g + 118, y + 12, { pas: 1.4, r: 0.85, c: "gris" });
    // Le même gaz : douze molécules, de plus en plus serrées.
    MOLECULES.slice(k * MOL, (k + 1) * MOL).forEach(([mx, my], j) => P.bille(mx, my, 1.6, "bleu", 0.15 + 0.01 * j));
    // P × V : 4V colonnes, 2P rangs — trente-deux points.
    P.etape(k === 2 ? "carillon" : "tic");
    for (let r = 0; r < 2 * Pr; r++) for (let c = 0; c < 4 * V; c++) P.point(X0 + 4 + c * SX, BAS(y) + 6 + r * SY, 1.5, "rose", 0.008 * (r * 4 * V + c));
    if (k === 2) P.texte(X0 + 112, 182, "P × V", { police: "titre", taille: 26, c: "rose" });
  });
};
// Les molécules s'agitent, chacune de son côté et tout d'un bloc ; les trois tas de P × V s'allument tour à tour.
export const vie: Vie = vies.selon(
  [
    (p) => p.c === "bleu",
    (p, _i, t) => {
      const k = proche(p.x, p.y, MOLECULES);
      return [0.9 * Math.sin(t * 5.1 + k * 2.3), 0.9 * Math.sin(t * 4.3 + k * 1.7), 1, 1];
    },
  ],
  [(p) => p.c === "rose", vies.tour(CENTRES_BARRES, { v: 1.2, ampl: 1.45 })],
);
