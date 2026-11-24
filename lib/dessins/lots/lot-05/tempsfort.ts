/* e8a78de4-53c8-42bf-92df-d90c4808d671 — En solfège, quel temps d'une mesure à 4/4 est le plus fort ? → Le premier temps. Une mesure à 4/4 sur la portée : quatre temps dont la taille dit la force, le premier, juste après la barre, le plus gros. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur } from "@/lib/dessins/planche";
export const nom = "tempsfort";

const MILIEU = 104; // la ligne du milieu de la portée
const BARRE = 92; // la barre de mesure, juste avant le premier temps
const FIN = 336;
// Les quatre temps : x, rayon (la force), couleur. Le premier fort, le troisième moyen, les deux autres faibles.
const TEMPS: ReadonlyArray<readonly [number, number, Couleur]> = [
  [134, 17, "rose"],
  [194, 6, "gris"],
  [250, 11, "encre"],
  [302, 6, "gris"],
];

export const dessin: Dessin = (P) => {
  // Le décor : la portée, ses cinq lignes, et la barre de fin.
  for (let k = 0; k < 5; k++) P.ligne(24, MILIEU - 32 + k * 16, FIN, MILIEU - 32 + k * 16, { pas: 3.2, r: 0.55, c: "pale" });
  P.ligne(FIN, MILIEU - 32, FIN, MILIEU + 32, { pas: 2.4, r: 0.7, c: "gris" });
  // La signature 4/4, puis la barre de mesure qui ouvre la mesure.
  P.etape("goutte");
  P.texte(52, MILIEU - 15, "4", { police: "titre", gras: true, taille: 30, c: "encre" });
  P.texte(52, MILIEU + 17, "4", { police: "titre", gras: true, taille: 30, c: "encre" });
  P.ligne(BARRE, MILIEU - 32, BARRE, MILIEU + 32, { pas: 2, r: 1, c: "encre", t0: 0, t1: 0.15 });
  // Les temps faibles, puis l'appui moyen, puis le dernier faible.
  const temps = (k: number) => {
    const [x, R, c] = TEMPS[k];
    P.disque(x, MILIEU, R, { d: R > 8 ? 1.5 : 1.2, r: (px, py) => 0.6 + 0.35 * Math.min(1, Math.hypot(px - x, py - MILIEU) / R), c, t: (px, py) => (0.15 * Math.hypot(px - x, py - MILIEU)) / R });
    P.cercle(x, MILIEU, R, { pas: 1.6, r: 0.8, c });
    P.texte(x, MILIEU + 58, String(k + 1), { police: "titre", gras: true, taille: k === 0 ? 22 : 16, c: k === 0 ? "rose" : "gris" });
  };
  for (const k of [1, 2, 3]) {
    P.etape("tic");
    temps(k);
  }
  // Le temps fort : le premier, juste après la barre.
  P.etape("carillon");
  temps(0);
  P.texte(134, 40, "temps fort", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Un métronome : chaque temps s'appuie à son tour, d'autant plus bas qu'il est fort.
export const vie: Vie = (p, _i, t) => {
  if (p.e < 2) return [0, 0, 1, 1];
  const k = TEMPS.findIndex(([x, R]) => Math.abs(p.x - x) <= R + 1);
  if (k < 0) return [0, 0, 1, 1];
  const u = (t * 1.6) % 4;
  const actif = Math.floor(u) === k;
  const coup = actif ? Math.sin(Math.PI * (u - k)) : 0;
  return [0, coup * TEMPS[k][1] * 0.22, 1 + 0.25 * coup, 1];
};
