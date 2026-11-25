/* e73d5156-3de5-44d0-96b5-623c3ea62ee3 — Comment appelle-t-on une note attaquée sur un temps faible et prolongée sur le temps fort suivant, procédé très présent dans le jazz et le funk ? → La syncope. Deux mesures à quatre temps, les temps forts en gros points : des notes partent sur les temps, puis une note rose attaquée sur le dernier temps faible s'étire par-dessus la barre et le temps fort qui suit. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "musiquesyncope";

// La ligne du temps, deux mesures de quatre temps.
const AXE = 176;
const BARRES = [36, 180, 324];
const TEMPS = Array.from({ length: 8 }, (_, k) => 54 + 36 * k);
const FORT = (k: number) => k % 4 === 0;
// Les notes ordinaires, chacune sur son temps : [temps, hauteur].
const NOTES: [number, number][] = [[0, 128], [1, 112], [2, 128], [5, 128], [6, 112], [7, 128]];
// La syncope : du 4e temps de la première mesure jusqu'au bord du 2e temps de la suivante.
const SYNC = { x0: TEMPS[3], x1: TEMPS[5] - 6, y: 94 };
const EP = 5;

const note = (P: Parameters<Dessin>[0], x0: number, x1: number, y: number, c: "encre" | "rose") => {
  P.semer((x, yy) => x >= x0 && x <= x1 && Math.abs(yy - y) <= EP, [x0, y - EP, x1, y + EP], {
    d: 1.25,
    r: 0.75,
    c,
    proba: (x, yy) => (x - x0 < 2 || x1 - x < 2 || EP - Math.abs(yy - y) < 1.6 ? 1 : c === "rose" ? 0.6 : 0.35),
    t: (x) => (0.25 * (x - x0)) / Math.max(1, x1 - x0),
  });
  // L'attaque : un trait plus marqué au début de la note.
  P.ligne(x0, y - EP - 2, x0, y + EP + 2, { pas: 1.3, r: 0.9, c });
};

export const dessin: Dessin = (P) => {
  // Le décor : la ligne du temps, les barres de mesure, un fil pâle au-dessus de chaque temps.
  P.ligne(24, AXE, 336, AXE, { pas: 3.2, r: 0.6, c: "pale" });
  for (const x of BARRES) P.ligne(x, 70, x, AXE + 10, { pas: 2.6, r: 0.75, c: "gris" });
  for (const x of TEMPS) P.ligne(x, 80, x, AXE - 10, { pas: 5, r: 0.45, c: "pale" });
  // Les huit temps : gros sur les temps forts, petits sur les faibles.
  TEMPS.forEach((x, k) => {
    P.etape("tic");
    if (FORT(k)) P.bille(x, AXE, 7, "encre", 0);
    else P.bille(x, AXE, 3, "gris", 0);
    if (k === 4) P.texte(x, AXE + 26, "temps fort", { police: "sans", gras: true, taille: 13, c: "encre" });
  });
  // Les notes ordinaires, chacune attaquée sur son temps.
  NOTES.forEach(([k, y]) => {
    P.etape("goutte");
    note(P, TEMPS[k], TEMPS[k] + 24, y, "encre");
  });
  // La réponse : attaquée sur un temps faible, tenue par-dessus le temps fort.
  P.etape("carillon");
  note(P, SYNC.x0, SYNC.x1, SYNC.y, "rose");
  P.texte((SYNC.x0 + SYNC.x1) / 2, SYNC.y - 22, "syncope", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// On bat la mesure : les temps s'allument l'un après l'autre, chaque note s'éclaire sur le sien, et la syncope reste allumée de son attaque jusqu'après le temps fort.
const BATTUE = 2.2;
export const vie: Vie = (p, _i, t) => {
  const k = Math.floor(t * BATTUE) % 8;
  if (p.e >= 1 && p.e <= 8) return [0, 0, p.e - 1 === k ? (FORT(k) ? 1.45 : 1.8) : 1, 1];
  if (p.e >= 9 && p.e <= 14) return [0, 0, NOTES[p.e - 9][0] === k ? 1.35 : 1, 1];
  if (p.e === 15) return [0, 0, k === 3 || k === 4 ? 1.35 : 1, 1];
  return [0, 0, 1, 1];
};
