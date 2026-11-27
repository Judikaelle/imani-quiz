/* 0b7bd4cd-4b89-43ca-9912-121c1604ac74 — Quelle règle énonce que le nombre de racines strictement positives d'un polynôme à coefficients réels, comptées avec multiplicité, est égal au nombre de changements de signe entre coefficients consécutifs non nuls, ou à ce nombre diminué d'un multiple de 2 ? → La règle des signes de Descartes. Les signes de x³ + x² − x − 1 (+ + − −) ne changent qu'une fois, et la courbe ne coupe l'axe qu'une fois du côté positif, en x = 1. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mathdescartes";

// Le repère : x de −2 à 1,5, y = f(x) de −3 à 3,1.
const X0 = 214, KX = 76, Y0 = 150, KY = 21;
const px = (u: number) => X0 + u * KX;
const py = (v: number) => Y0 - v * KY;
const f = (u: number) => u ** 3 + u ** 2 - u - 1;

// La ligne des coefficients : quatre signes, chacun devant son terme.
const LIGNE = 34;
const TERMES: [string, string, number][] = [
  ["+", "x³", 72],
  ["+", "x²", 142],
  ["−", "x", 212],
  ["−", "1", 282],
];
const xSigne = (k: number) => TERMES[k][2] - 12;

export const dessin: Dessin = (P) => {
  // Le décor : les deux axes, la demi-droite positive un peu plus marquée.
  P.ligne(px(-2.1), Y0, px(0), Y0, { pas: 3.4, r: 0.6, c: "pale" });
  P.ligne(px(0), Y0, px(1.58), Y0, { pas: 2.6, r: 0.75, c: "gris" });
  P.ligne(px(0), py(-3.1), px(0), py(3.2), { pas: 3.4, r: 0.6, c: "pale" });

  // Les quatre coefficients, un par un : + + − −.
  TERMES.forEach(([s, terme, x]) => {
    P.etape("tic");
    P.texte(x - 12, LIGNE, s, { police: "sans", gras: true, taille: 22, c: "encre" });
    P.texte(x + 8, LIGNE + 1, terme, { police: "sans", taille: 17, c: "gris" });
  });

  // Le seul changement de signe : un arc rose du deuxième au troisième.
  P.etape("goutte");
  const [a, b] = [xSigne(1), xSigne(2)];
  for (let j = 0; j <= 34; j++) {
    const u = j / 34;
    P.point(a + (b - a) * u, LIGNE - 14 - 9 * Math.sin(Math.PI * u), 0.95, "rose", 0.25 * u);
  }

  // La courbe de x³ + x² − x − 1, tracée de gauche à droite.
  P.etape("souffle");
  const pts: [number, number][] = [];
  for (let u = -1.98; u <= 1.5; u += 0.01) pts.push([px(u), py(f(u))]);
  P.trace(pts, { pas: 1.5, r: 1.05, c: "encre", t0: 0, t1: 0.5 });

  // La réponse : une seule racine positive, x = 1.
  P.etape("carillon");
  P.disque(px(1), Y0, 5, { d: 0.9, r: 0.75, c: "rose" });
  P.cercle(px(1), Y0, 9, { pas: 1.8, r: 0.6, c: "rose" });
  P.texte(px(1) + 14, Y0 + 20, "x = 1", { aligne: "left", police: "sans", gras: true, taille: 17, c: "rose" });
};

// La racine positive bat doucement, et l'arc du changement de signe avec elle.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const s = 1 + 0.35 * Math.max(0, Math.sin(t * 2.6)) ** 2;
  if (p.y > 100) return [(p.x - px(1)) * (s - 1) * 0.25, (p.y - Y0) * (s - 1) * 0.25, s, 1];
  return [0, -1.5 * (s - 1) / 0.35, 1, 1];
};
