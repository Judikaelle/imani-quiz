/* d831b571-c43d-461c-9856-451e7df1aa73 — En 1927, quel principe formulé par Werner Heisenberg établit qu'il est impossible de connaître simultanément avec une précision arbitraire la position et la quantité de mouvement d'une particule ? → Le principe d'incertitude. Deux fois la même particule : à gauche, sa position tient dans un point mais son élan part dans tous les sens ; à droite, l'élan est une seule flèche nette mais la position s'étale — puis Δx·Δp ≥ ℏ/2. */
import { dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "physheisenberg";

const Y = 100;
const G = 70, D = 238; // les centres des deux particules
const RG = 5, RD = 34;
// L'éventail des élans possibles, à gauche : directions et longueurs dispersées.
const EVENTAIL: [number, number][] = [
  [-0.62, 52], [-0.45, 74], [-0.3, 60], [-0.14, 82], [0, 66], [0.15, 78], [0.31, 56], [0.47, 72], [0.62, 50],
];

function fleche(P: Pinceau, x0: number, y0: number, a: number, L: number, c: Couleur, r: number) {
  const [x1, y1] = [x0 + L * Math.cos(a), y0 + L * Math.sin(a)];
  P.ligne(x0, y0, x1, y1, { pas: 2.2, r, c, t0: 0, t1: 0.15 });
  for (const s of [-1, 1]) {
    const b = a + Math.PI + s * 0.45;
    P.ligne(x1, y1, x1 + 9 * Math.cos(b), y1 + 9 * Math.sin(b), { pas: 1.8, r, c, t0: 0.15, t1: 0.2 });
  }
}

// Une accolade sous une particule, de la largeur de sa position.
function largeur(P: Pinceau, cx: number, R: number) {
  const y = Y + 46;
  P.trace([[cx - R, y - 5], [cx - R, y], [cx + R, y], [cx + R, y - 5]], { pas: 2, r: 0.75, c: "gris", t0: 0, t1: 0.15 });
  P.texte(cx, y + 13, "Δx", { police: "sans", gras: true, taille: 14, c: "gris" });
}

export const dessin: Dessin = (P) => {
  // Le décor : une cloison entre les deux mesures.
  P.ligne(180, 30, 180, 175, { pas: 3.4, r: 0.6, c: "pale" });

  // À gauche : la position, nette.
  P.etape("goutte");
  P.disque(G, Y, RG, { d: 0.9, r: 0.8, c: "encre", t: () => 0 });
  largeur(P, G, RG);
  // … et l'élan, éparpillé : des flèches dans tous les sens.
  P.etape("souffle");
  EVENTAIL.forEach(([a, L], k) => fleche(P, G + 8 * Math.cos(a), Y + 8 * Math.sin(a), a, L, "gris", 0.75 - 0.02 * k));
  P.texte(G + 52, Y - 58, "Δp", { police: "sans", gras: true, taille: 14, c: "gris" });

  // À droite : la position, floue.
  P.etape("souffle");
  P.disque(D, Y, RD, {
    d: 2.1,
    r: (x, y) => 0.95 - (0.45 * dist(x, y, D, Y)) / RD,
    c: "encre",
    proba: (x, y) => Math.exp(-((dist(x, y, D, Y) / (RD * 0.55)) ** 2)),
    t: (x, y) => (0.3 * dist(x, y, D, Y)) / RD,
  });
  largeur(P, D, RD);
  // … et l'élan, net : une seule flèche.
  P.etape("goutte");
  fleche(P, D + 6, Y, 0, 84, "encre", 1.05);
  P.texte(D + 52, Y - 16, "Δp", { police: "sans", gras: true, taille: 14, c: "encre" });

  // La règle : le produit des deux flous ne descend jamais sous ℏ/2.
  P.etape("carillon");
  P.texte(180, 212, "Δx · Δp ≥ ℏ/2", { police: "titre", taille: 26, c: "rose" });
};

// À gauche, l'éventail des élans hésite ; à droite, la particule elle-même ne tient pas en place.
export const vie: Vie = vies.selon(
  [(p) => p.e === 2, vies.balance(G, Y, { ampl: 0.12, v: 1.7 })],
  [(p) => p.e === 3, (_p, _i, t) => [4 * Math.sin(t * 1.3) + 1.5 * Math.sin(t * 3.1), 2 * Math.sin(t * 1.9), 1, 1]],
);
