/* eb962b2b-e997-46b6-8c42-bb7c31b90e9b — En biologie de l'évolution, comment appelle-t-on l'idée que tous les êtres vivants descendent d'un seul et même ancêtre ? → L'ascendance commune. Seize espèces d'aujourd'hui, en haut ; leurs lignées se rejoignent deux à deux en descendant, jusqu'à un seul point : l'ancêtre commun. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "vivantancetre";

const HAUT = 40;
// Les hauteurs où les lignées se rejoignent, niveau par niveau (de la plus récente à l'ancêtre).
const NIVEAUX = [78, 118, 152, 188];
// Les seize espèces d'aujourd'hui, et les nœuds de chaque niveau : un nœud au milieu de ses deux enfants.
const FEUILLES: [number, number][] = Array.from({ length: 16 }, (_, k): [number, number] => [30 + k * 20, HAUT]);
const NOEUDS: [number, number][][] = [FEUILLES];
NIVEAUX.forEach((y, n) => {
  const avant = NOEUDS[n];
  // Un léger décalage, pour que l'arbre ne soit pas une grille.
  NOEUDS.push(Array.from({ length: avant.length / 2 }, (_, k): [number, number] => [(avant[2 * k][0] + avant[2 * k + 1][0]) / 2, y + ((k * 7) % 3) * 4 - 4]));
});
const RACINE = NOEUDS[4][0];
const DUREE = 0.3;

/** Une lignée : de l'enfant, elle descend, puis s'incurve vers son parent. */
function lignee(P: Pinceau, [x0, y0]: [number, number], [x1, y1]: [number, number], r: number) {
  const n = Math.max(8, Math.round(Math.hypot(x1 - x0, y1 - y0) / 2.2));
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = x0 + (x1 - x0) * (u * u);
    const y = y0 + (y1 - y0) * u;
    P.point(x, y, r, "encre", DUREE * u);
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : la ligne d'aujourd'hui, où vivent les espèces.
  P.ligne(18, HAUT, 342, HAUT, { pas: 3.4, r: 0.55, c: "pale" });
  // Le vivant d'aujourd'hui : seize espèces.
  P.etape("souffle");
  FEUILLES.forEach(([x, y], k) => P.bille(x, y - 9, 5, "vert", 0.015 * k));
  // En descendant le temps, les lignées se rejoignent deux à deux.
  for (let n = 1; n <= 4; n++) {
    P.etape(n === 4 ? "carillon" : "goutte");
    NOEUDS[n].forEach((parent, k) => {
      for (const enfant of [NOEUDS[n - 1][2 * k], NOEUDS[n - 1][2 * k + 1]]) lignee(P, enfant, parent, n === 4 ? 1.1 : 0.95);
    });
    if (n === 4) {
      P.disque(RACINE[0], RACINE[1], 7, { d: 1.1, r: 0.8, c: "rose", t0: DUREE, t1: DUREE + 0.1 });
      P.texte(RACINE[0], RACINE[1] + 26, "un seul ancêtre", { police: "sans", gras: true, taille: 15, c: "rose" });
    }
  }
};

// Depuis l'ancêtre, une onde remonte toutes les lignées jusqu'aux espèces d'aujourd'hui.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 0 || p.c === "rose") return p.c === "rose" ? [0, 0, 1 + 0.25 * Math.sin(t * 2.4), 1] : [0, 0, 1, 1];
  const u = RACINE[1] - p.y - ((t * 70) % 220);
  return [0, 0, 1 + 0.7 * Math.exp(-(u * u) / 120), 1];
};
