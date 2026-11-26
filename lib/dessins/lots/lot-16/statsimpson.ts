/* 3c9b8dfb-832d-4138-9b9e-043693bfb829 — Comment appelle-t-on le paradoxe statistique dans lequel une tendance observée séparément dans plusieurs groupes de données s'inverse lorsque ces groupes sont combinés en un seul ensemble ? → Le paradoxe de Simpson. Deux traitements contre les calculs rénaux : A (bleu) guérit mieux que B (orange) pour les petits calculs et pour les gros, mais B passe devant une fois tout réuni — les barres de A sont larges chez les gros, où on l'a surtout donné. */
import { barre, forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "statsimpson";

// L'étude classique des calculs rénaux (Charig, 1986) : guérisons et nombre de malades.
// La hauteur dit le taux de guérison (au-dessus de 50 %), la largeur le nombre de malades.
const SOL = 186;
const haut = (taux: number) => SOL - (taux - 50) * 3.2;
const large = (n: number) => 8 + n / 10;
type Barre = { x: number; taux: number; n: number; c: "bleu" | "orange"; l: string };
const GROUPES: { x: number; barres: [Barre, Barre] }[] = [
  { x: 68, barres: [{ x: 0, taux: 93, n: 87, c: "bleu", l: "A" }, { x: 0, taux: 87, n: 270, c: "orange", l: "B" }] },
  { x: 168, barres: [{ x: 0, taux: 73, n: 263, c: "bleu", l: "A" }, { x: 0, taux: 69, n: 80, c: "orange", l: "B" }] },
  { x: 286, barres: [{ x: 0, taux: 78, n: 350, c: "bleu", l: "A" }, { x: 0, taux: 83, n: 350, c: "orange", l: "B" }] },
];
// Les deux barres d'un groupe, côte à côte, centrées sur le groupe.
for (const g of GROUPES) {
  const [a, b] = g.barres;
  const total = large(a.n) + 5 + large(b.n);
  a.x = g.x - total / 2 + large(a.n) / 2;
  b.x = g.x + total / 2 - large(b.n) / 2;
}

/** Un calcul : un caillou bosselé. */
function caillou(P: Pinceau, x: number, y: number, R: number) {
  const dedans = (px: number, py: number) => {
    const a = Math.atan2(py - y, px - x);
    return Math.hypot(px - x, (py - y) * 1.25) <= R * (1 + 0.12 * Math.sin(3 * a + 1) + 0.08 * Math.sin(5 * a));
  };
  forme(P, dedans, [x - R * 1.3, y - R * 1.3, x + R * 1.3, y + R * 1.3], "gris", { d: 1.1, r: 0.6, fond: 0.35 });
}

function poser(P: Pinceau, b: Barre) {
  barre(P, b.x, SOL, haut(b.taux), large(b.n), b.c);
  P.texte(b.x, SOL + 12, b.l, { police: "sans", gras: true, taille: 13, c: b.c });
}

export const dessin: Dessin = (P) => {
  // Le décor : le sol commun des barres.
  P.ligne(22, SOL + 2, 340, SOL + 2, { pas: 3.4, r: 0.6, c: "pale" });
  // Les petits calculs : A devant.
  P.etape("goutte");
  caillou(P, GROUPES[0].x, 30, 6);
  poser(P, GROUPES[0].barres[0]);
  P.etape("goutte");
  poser(P, GROUPES[0].barres[1]);
  // Les gros calculs : A devant encore.
  P.etape("goutte");
  caillou(P, GROUPES[1].x, 84, 13);
  poser(P, GROUPES[1].barres[0]);
  P.etape("goutte");
  poser(P, GROUPES[1].barres[1]);
  // Tout réuni : petits et gros ensemble.
  P.etape("goutte");
  caillou(P, GROUPES[2].x - 14, 68, 6);
  caillou(P, GROUPES[2].x + 10, 64, 13);
  poser(P, GROUPES[2].barres[0]);
  // La réponse : B passe devant.
  P.etape("carillon");
  poser(P, GROUPES[2].barres[1]);
  P.texte(GROUPES[2].x, 222, "tout réuni", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Les trois comparaisons s'allument tour à tour : petits, gros, tout réuni.
export const vie: Vie = vies.tour(
  GROUPES.map((g) => [g.x, SOL - 40]),
  { filtre: (p) => p.c === "bleu" || p.c === "orange", v: 1.1, ampl: 1.35 },
);
