/* 07949343-883e-4a1e-9d94-69cc8eeb935c — Quelle loi physico-chimique énonce qu'à volume constant, la pression d'un gaz est proportionnelle à sa température absolue ? → La loi de Gay-Lussac. Trois boîtes identiques, chacune avec le même gaz, de plus en plus chaudes : chacune monte d'autant en pression qu'elle avance en température, et la droite rose qui les relie part du zéro absolu. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "gaylussacboites";

// Le graphique : la température absolue en x, la pression en y.
const OX = 42, OY = 206, PENTE = 50 / 80;
const DEMI_L = 24, DEMI_H = 18;
const BOITES: [number, number][] = [1, 2, 3].map((k): [number, number] => [OX + 80 * k, OY - 50 * k]);
// Le même gaz dans chaque boîte : neuf molécules, à la même place au départ.
const MOLECULES: [number, number][] = [[-14, -9], [-3, -11], [10, -8], [-16, 2], [-5, 0], [7, 3], [16, -1], [-9, 10], [11, 11]];
const CHALEUR = ["jaune", "orange", "rouge"] as const;
const dansUneBoite = (x: number, y: number) => BOITES.some(([cx, cy]) => Math.abs(x - cx) < DEMI_L + 3 && Math.abs(y - cy) < DEMI_H + 3);

export const dessin: Dessin = (P) => {
  // Le décor : les deux axes.
  P.ligne(OX, OY, 336, OY, { pas: 3, r: 0.7, c: "gris" });
  P.ligne(OX, OY, OX, 16, { pas: 3, r: 0.7, c: "gris" });
  P.texte(344, OY, "T", { police: "sans", gras: true, taille: 15, c: "gris" });
  P.texte(OX, 8, "P", { police: "sans", gras: true, taille: 15, c: "gris" });
  // Trois boîtes de même volume, de plus en plus chaudes.
  BOITES.forEach(([cx, cy], k) => {
    P.etape("goutte");
    P.trace(
      [[cx - DEMI_L, cy - DEMI_H], [cx + DEMI_L, cy - DEMI_H], [cx + DEMI_L, cy + DEMI_H], [cx - DEMI_L, cy + DEMI_H]],
      { ferme: true, pas: 1.6, r: 0.95, c: "encre", t0: 0, t1: 0.15 },
    );
    for (const [mx, my] of MOLECULES) P.bille(cx + mx, cy + my, 2.6, CHALEUR[k], 0.15);
  });
  // La réponse : une droite qui part du zéro absolu.
  P.etape("carillon");
  const n = 120;
  for (let j = 0; j <= n; j++) {
    const x = OX + (j * (334 - OX)) / n, y = OY - (x - OX) * PENTE;
    if (!dansUneBoite(x, y)) P.point(x, y, 1, "rose", (0.35 * j) / n);
  }
  P.bille(OX, OY, 3.4, "rose", 0);
  P.texte(OX + 4, OY + 18, "0 K", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Les molécules s'agitent, d'autant plus fort que la boîte est chaude ; les boîtes ne bougent pas.
export const vie: Vie = (p, _i, t) => {
  const k = CHALEUR.indexOf(p.c as (typeof CHALEUR)[number]);
  if (k < 0) return [0, 0, 1, 1];
  const [cx, cy] = BOITES[k];
  let j = 0, m = Infinity;
  MOLECULES.forEach(([mx, my], q) => {
    const d = (p.x - cx - mx) ** 2 + (p.y - cy - my) ** 2;
    if (d < m) [m, j] = [d, q];
  });
  const a = 0.9 * (k + 1), w = 2 + 1.5 * k;
  return [a * Math.sin(t * w + j * 1.7), a * 0.8 * Math.cos(t * w * 1.3 + j * 2.3), 1, 1];
};
