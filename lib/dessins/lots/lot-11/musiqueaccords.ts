/* c88c5d27-b3dc-429c-88f3-7bf412b90e99 — Dans une gamme majeure, quels sont les trois accords dits « primaires » qui, à eux seuls, contiennent toutes les notes de la gamme ? → Les accords des degrés I, IV et V. Les sept notes de do majeur en colonnes ; les accords I (do-mi-sol), IV (fa-la-do) et V (sol-si-ré) posent leurs trois notes, chacun sur sa ligne, et la rangée du bas, rose, montre qu'aucune colonne n'est restée vide. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "musiqueaccords";

const NOTES = ["do", "ré", "mi", "fa", "sol", "la", "si"];
const X0 = 108, PAS = 36;
const xDe = (k: number) => X0 + k * PAS;
// Les trois accords primaires de do majeur, par leurs colonnes.
const ACCORDS = [
  { degre: "I", notes: [0, 2, 4], y: 82 },   // do-mi-sol
  { degre: "IV", notes: [3, 5, 0], y: 122 }, // fa-la-do
  { degre: "V", notes: [4, 6, 1], y: 162 },  // sol-si-ré
];
const Y_TOUTES = 210;

/** Une tête de note : une ellipse pleine, penchée comme sur une partition. */
const tete = (P: Pinceau, x: number, y: number, c: Couleur, t: number) => {
  const [rx, ry, a] = [8.5, 6, -0.38];
  P.semer(
    (px, py) => {
      const [dx, dy] = [px - x, py - y];
      const [u, v] = [dx * Math.cos(a) + dy * Math.sin(a), -dx * Math.sin(a) + dy * Math.cos(a)];
      return (u / rx) ** 2 + (v / ry) ** 2 <= 1;
    },
    [x - rx, y - rx, x + rx, y + rx],
    { d: 1, r: 0.75, c, t0: t, t1: t + 0.05 },
  );
};

export const dessin: Dessin = (P) => {
  // Le décor : une colonne par note, et sa place vide à chaque ligne.
  NOTES.forEach((n, k) => {
    P.texte(xDe(k), 40, n, { police: "sans", gras: true, taille: 16, c: "encre" });
    P.ligne(xDe(k), 58, xDe(k), Y_TOUTES + 10, { pas: 4, r: 0.5, c: "pale" });
  });
  P.ligne(X0 - 22, Y_TOUTES - 22, xDe(6) + 22, Y_TOUTES - 22, { pas: 3, r: 0.6, c: "pale" });
  // Les trois accords, l'un après l'autre : trois notes chacun.
  ACCORDS.forEach(({ degre, notes, y }) => {
    P.etape("goutte");
    P.texte(52, y, degre, { police: "titre", taille: 24, c: "encre" });
    notes.forEach((k, j) => tete(P, xDe(k), y, "encre", 0.08 * j));
  });
  // Les sept notes, toutes prises : pas une colonne vide.
  P.etape("carillon");
  NOTES.forEach((_n, k) => tete(P, xDe(k), Y_TOUTES, "rose", 0.04 * k));
};

// I, IV, V, I… : chaque accord sonne à son tour, et ses trois notes s'allument
// aussi dans la rangée du bas.
const NB = ACCORDS.length;
export const vie: Vie = (p, _i, t) => {
  const k = Math.floor(t * 1.2) % NB;
  const col = Math.round((p.x - X0) / PAS);
  if (p.e === k + 1) return [0, 0, 1.45, 1];
  if (p.e === NB + 1 && ACCORDS[k].notes.includes(col)) return [0, 0, 1.4, 1];
  return [0, 0, 1, 1];
};
