/* f382f558-feba-479d-a110-0aac01bad1fe — Quel théorème de combinatoire énonce que, dans tout graphe complet suffisamment grand dont les arêtes sont coloriées avec deux couleurs, il existe toujours un sous-graphe complet monochrome d'une taille donnée ? → Le théorème de Ramsey. Six personnes, et leurs quinze liens tirés un à un en deux couleurs (se connaissent, ne se connaissent pas) : à la fin, trois d'entre elles forment un triangle d'une seule couleur. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "ramseysix";

const CX = 180, CY = 120, R = 92;
// Les six places, en hexagone, la pointe en haut.
const PLACES: [number, number][] = Array.from({ length: 6 }, (_, k): [number, number] => {
  const a = -Math.PI / 2 + (k * Math.PI) / 3;
  return [CX + R * Math.cos(a), CY + R * Math.sin(a)];
});
// Le coloriage : un pentagone (A0…A4, côtés bleus, diagonales vertes) et un sixième, A5,
// bleu vers A0 et A1, vert vers les trois autres. Il ne contient que deux triangles
// d'une seule couleur — le minimum pour six personnes. A5, A2 et A4 font le vert,
// placés aux places 0, 2 et 4 pour qu'il se voie.
const PLACE_DE = [1, 3, 2, 5, 4, 0];
const couleurDe = (i: number, j: number): Couleur => {
  if (i === 5 || j === 5) return (i === 5 ? j : i) <= 1 ? "bleu" : "vert";
  const d = Math.abs(i - j);
  return d === 1 || d === 4 ? "bleu" : "vert";
};
const LIENS: [number, number, Couleur][] = [];
for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) LIENS.push([PLACE_DE[i], PLACE_DE[j], couleurDe(i, j)]);
const TRIANGLE = [0, 2, 4];

/** Une personne : la tête, et les épaules. */
function personne(P: Pinceau, x: number, y: number, c: Couleur) {
  P.bille(x, y - 6, 5, c, 0);
  P.semer((px, py) => py <= y + 10 && ((px - x) / 8.5) ** 2 + ((py - (y + 10)) / 8) ** 2 <= 1, [x - 9, y + 1, x + 9, y + 10], { d: 1.05, r: 0.7, c, t0: 0.03, t1: 0.08 });
}
/** Un lien entre deux places, arrêté avant les personnes. */
function lien(P: Pinceau, a: number, b: number, c: Couleur, r: number, pas: number) {
  const [[x1, y1], [x2, y2]] = [PLACES[a], PLACES[b]];
  const L = Math.hypot(x2 - x1, y2 - y1), u = 14 / L;
  P.ligne(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, x2 - (x2 - x1) * u, y2 - (y2 - y1) * u, { pas, r, c, t0: 0, t1: 0.12 });
}

export const dessin: Dessin = (P) => {
  // Le décor : la table ronde autour de laquelle ils sont.
  P.cercle(CX, CY, R + 16, { pas: 3.4, r: 0.55, c: "pale" });
  // Six personnes.
  PLACES.forEach(([x, y]) => {
    P.etape("goutte");
    personne(P, x, y, "encre");
  });
  // Quinze liens, un par paire, chacun d'une des deux couleurs.
  LIENS.forEach(([a, b, c]) => {
    P.etape("tic");
    lien(P, a, b, c, 0.8, 3.2);
  });
  // Trois personnes liées d'une seule couleur : le désordre total est impossible.
  P.etape("carillon");
  TRIANGLE.forEach((a, k) => {
    lien(P, a, TRIANGLE[(k + 1) % 3], "vert", 1.35, 2);
    const [x, y] = PLACES[a];
    P.cercle(x, y - 1, 15, { pas: 2, r: 0.8, c: "rose" });
  });
};

// Le triangle d'une seule couleur : une lueur en fait le tour.
export const vie: Vie = vies.lueur(CX, CY, { filtre: (p) => p.e === 22, v: 0.3, ampl: 0.8 });
