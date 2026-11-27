/* 8bfe7ff1-c861-41e9-9720-0cfdbd669484 — Comment appelle-t-on le fait de juger un événement probable simplement parce qu'il ressemble au cas typique d'une catégorie, en ignorant les probabilités réelles ? → Le biais de représentativité. Steve, timide et rangé, file vers les deux bibliothécaires qui lui ressemblent ; la foule des agriculteurs, bien plus nombreuse, était restée de côté. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "biaisbiblio";

// La foule des agriculteurs, à gauche : bien plus nombreuse (le nombre est une image, pas une statistique).
const FERME: [number, number][] = [];
for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) FERME.push([30 + c * 22 + (r % 2) * 8, 92 + r * 25]);
// La bibliothèque, à droite, et ses deux bibliothécaires.
const ETAGERE = { x0: 256, x1: 338, y0: 34, y1: 100 };
const BIBLI: [number, number][] = [[278, 142], [316, 142]];
const STEVE: [number, number] = [226, 218];

/** Une silhouette : tête, buste, jambes ; un chapeau pour qui travaille aux champs. */
function personne(P: Pinceau, x: number, pied: number, h: number, c: Couleur, chapeau: boolean, t = 0) {
  const tete = h * (h > 20 ? 0.13 : 0.17);
  P.bille(x, pied - h + tete, tete, c, t);
  const haut = pied - h + 2 * tete + 1;
  const taille = pied - h * 0.42;
  P.semer(
    (px, py) => {
      const dx = Math.abs(px - x);
      if (py < taille) return dx <= h * 0.17;
      return dx <= h * 0.13 && dx >= h * 0.03;
    },
    [x - h * 0.2, haut, x + h * 0.2, pied],
    { d: h > 20 ? 1.15 : 1, r: h > 20 ? 0.72 : 0.6, c, t: () => t + 0.02 },
  );
  if (chapeau) {
    // Le bord du chapeau, à mi-front, et sa calotte au-dessus.
    const bord = pied - h + tete * 0.55;
    P.ligne(x - tete * 1.9, bord, x + tete * 1.9, bord, { pas: 1, r: 0.65, c, t0: t, t1: t });
    P.semer(() => true, [x - tete * 0.9, bord - tete * 1.3, x + tete * 0.9, bord], { d: 0.9, r: 0.6, c, t: () => t });
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : le sol de la bibliothèque.
  P.ligne(244, BIBLI[0][1] + 1, 346, BIBLI[0][1] + 1, { pas: 3.4, r: 0.55, c: "pale" });
  // Steve, timide et rangé.
  P.etape("goutte");
  personne(P, STEVE[0], STEVE[1], 34, "rose", false);
  // La bibliothèque : l'étagère, ses livres, et deux bibliothécaires.
  P.etape("goutte");
  const { x0, x1, y0, y1 } = ETAGERE;
  P.trace([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { ferme: true, pas: 1.8, r: 0.75, c: "encre", t0: 0, t1: 0.15 });
  for (const ys of [y0 + 22, y0 + 44]) P.ligne(x0, ys, x1, ys, { pas: 1.8, r: 0.7, c: "encre" });
  for (let rang = 0; rang < 3; rang++)
    for (let x = x0 + 4; x < x1 - 2; x += 4.2) {
      const bas = y0 + 22 * (rang + 1) - 1.5;
      const haut = bas - 12 - ((x * 7 + rang * 5) % 6);
      P.ligne(x, bas, x, haut, { pas: 1.4, r: 0.6, c: "gris", t0: 0.1, t1: 0.15 });
    }
  BIBLI.forEach(([x, y]) => personne(P, x, y, 30, "encre", false, 0.15));
  P.texte(297, 20, "bibliothécaires", { police: "sans", gras: true, taille: 12, c: "encre" });
  // Il « ressemble » à un bibliothécaire : on le range là, sans compter.
  P.etape("faux");
  const [ax, ay] = [BIBLI[0][0] - 6, BIBLI[0][1] + 8];
  P.trace([[STEVE[0] + 6, STEVE[1] - 30], [STEVE[0] + 22, 172], [ax, ay]], { pas: 2.4, r: 0.85, c: "rose", t0: 0, t1: 0.2 });
  P.ligne(ax, ay, ax - 7, ay + 1, { pas: 1.4, r: 0.85, c: "rose", t0: 0.2, t1: 0.22 });
  P.ligne(ax, ay, ax - 2, ay + 7, { pas: 1.4, r: 0.85, c: "rose", t0: 0.2, t1: 0.22 });
  // Mais les agriculteurs sont bien plus nombreux.
  P.etape("carillon");
  FERME.forEach(([x, y]) => personne(P, x, y, 19, "vert", true, (0.35 * (x - 30)) / 190));
  P.texte(112, 54, "agriculteurs", { police: "sans", gras: true, taille: 15, c: "vert" });
};

// Une vague parcourt la foule des champs : on voit combien ils sont. Steve hésite, d'un pied sur l'autre.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 4) {
    const u = p.x - (((t * 70) % 260) - 30);
    return [0, -1.6 * Math.exp(-(u * u) / 300), 1, 1];
  }
  if (p.e === 1) return [1.2 * Math.sin(t * 1.6), 0, 1, 1];
  return [0, 0, 1, 1];
};
