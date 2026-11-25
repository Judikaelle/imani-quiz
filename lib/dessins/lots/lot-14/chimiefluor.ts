/* 46f9b961-4122-480d-a1da-05d0e3db2931 — Quel élément chimique possède la plus haute électronégativité de tous, avec une valeur de 3,98 sur l'échelle de Pauling ? → Le fluor. Le tableau périodique, un disque par case, qui grossit à mesure qu'on monte et qu'on va vers la droite ; tout en haut à droite, juste avant la colonne vide des gaz nobles, le fluor s'allume : 3,98. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimiefluor";

const PX = 17.6, PY = 24, X0 = 22, Y0 = 52;
const xDe = (col: number) => X0 + (col - 1) * PX;
const yDe = (ligne: number) => Y0 + (ligne - 1) * PY;
/** Les cases du tableau, sans les gaz nobles : la ligne 1 n'a que l'hydrogène, les lignes 2 et 3 sautent les colonnes 3 à 12. */
const existe = (ligne: number, col: number) => (ligne === 1 ? col === 1 || col === 18 : ligne <= 3 ? col <= 2 || col >= 13 : true);
const CASES: [number, number][] = [];
for (let ligne = 1; ligne <= 7; ligne++) for (let col = 1; col <= 17; col++) if (existe(ligne, col)) CASES.push([ligne, col]);
/** La tendance, de 0 à 1 : plus forte vers la droite et vers le haut. */
const force = (ligne: number, col: number) => 0.65 * ((col - 1) / 16) + 0.35 * ((7 - ligne) / 6);
const F = { x: xDe(17), y: yDe(2) };

export const dessin: Dessin = (P) => {
  // Le décor : la forme du tableau, une marque par case, gaz nobles compris.
  for (let ligne = 1; ligne <= 7; ligne++)
    for (let col = 1; col <= 18; col++) {
      if (!existe(ligne, col)) continue;
      if (col === 18) P.cercle(xDe(col), yDe(ligne), 4.2, { pas: 1.8, r: 0.5, c: "pale" });
      else P.point(xDe(col), yDe(ligne), 0.9, "pale");
    }
  // Chaque élément, d'autant plus gros qu'il attire les électrons : la vague monte vers la droite.
  P.etape("souffle");
  for (const [ligne, col] of CASES) {
    if (ligne === 2 && col === 17) continue;
    const v = force(ligne, col), [x, y] = [xDe(col), yDe(ligne)];
    P.disque(x, y, 1.4 + 4.2 * v, { d: 1.15 - 0.25 * v, r: 0.45 + 0.35 * v, c: () => (P.rng() < 0.25 + 0.75 * v ? "encre" : "gris"), t: () => 0.7 * v + 0.02 * P.rng() });
  }
  // Le fluor, au sommet.
  P.etape("carillon");
  P.disque(F.x, F.y, 7.6, { d: 0.95, r: 0.7, c: "rose", proba: (x, y) => (Math.hypot(x - F.x, y - F.y) > 5.5 ? 1 : 0.45) });
  P.cercle(F.x, F.y, 10.5, { pas: 1.4, r: 0.7, c: "rose" });
  P.texte(F.x, F.y + 0.5, "F", { police: "sans", gras: true, taille: 11, c: "encre" });
  P.texte(F.x + 8, 32, "3,98", { police: "titre", taille: 22, c: "rose", aligne: "right" });
};

// La vague repasse du bas à gauche vers le haut à droite ; le fluor bat.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 2) {
    const s = 0.06 * Math.max(0, Math.sin(t * 2.6)) ** 4;
    return [(p.x - F.x) * s, (p.y - F.y) * s, 1, 1];
  }
  if (p.e !== 1) return [0, 0, 1, 1];
  const v = force((p.y - Y0) / PY + 1, (p.x - X0) / PX + 1), u = v - (((t * 0.4) % 1.4) - 0.2);
  return [0, 0, 1 + 0.4 * Math.exp(-(u * u) / 0.004), 1];
};
