/* 86f97e24-069d-4bb7-8ba2-6433b93356c9 — Quelle loi de la chimie, énoncée au début du XIXe siècle, veut que lorsque deux éléments forment plusieurs composés, les masses de l'un qui s'unissent à une même masse de l'autre soient entre elles comme de petits nombres entiers ? → La loi des proportions multiples. Le même atome d'azote, d'abord avec un atome d'oxygène (NO), puis avec deux (NO₂) : l'oxygène double, par atome entier. */
import { sphere, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimiedalton";

const RN = 24, RO = 19;
// NO, à gauche : l'azote et son oxygène, à plat.
const N1: [number, number] = [80, 116];
const O1: [number, number] = [N1[0] + RN + RO, N1[1]];
// NO₂, à droite : la molécule coudée, ses deux oxygènes de part et d'autre.
const N2: [number, number] = [256, 128];
const ANGLE = (67 * Math.PI) / 180, LIEN = RN + RO;
const O2: [number, number][] = [-1, 1].map((s): [number, number] => [N2[0] + s * LIEN * Math.sin(ANGLE), N2[1] - LIEN * Math.cos(ANGLE)]);

export const dessin: Dessin = (P) => {
  // Le décor : un plateau sous chaque molécule.
  for (const x of [N1[0] + 22, N2[0]]) P.ligne(x - 62, 168, x + 62, 168, { pas: 3.4, r: 0.6, c: "pale" });
  // NO : un azote, un oxygène.
  P.etape("goutte");
  sphere(P, ...N1, RN, "bleu", "indigo");
  P.etape("goutte");
  sphere(P, ...O1, RO, "rouge", "rouge");
  P.texte(N1[0] + 22, 190, "NO", { police: "titre", taille: 24, c: "encre" });
  // NO₂ : le même azote…
  P.etape("goutte");
  sphere(P, ...N2, RN, "bleu", "indigo");
  // … un oxygène, puis un deuxième : le compte double, en entier.
  P.etape("goutte");
  sphere(P, ...O2[0], RO, "rouge", "rouge");
  P.etape("carillon");
  sphere(P, ...O2[1], RO, "rouge", "rouge");
  P.texte(N2[0], 190, "NO₂", { police: "titre", taille: 24, c: "encre" });
  P.texte(N2[0], 58, "×2", { police: "titre", taille: 26, c: "rose" });
};

// Les molécules vibrent : l'oxygène de NO s'étire, les deux de NO₂ se plient en ciseaux autour de l'azote.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 2) return [1.2 * Math.sin(t * 2.6), 0, 1, 1];
  if (p.e === 4 || p.e === 5) return [...tourne(p, N2[0], N2[1], (p.e === 4 ? 1 : -1) * 0.07 * Math.sin(t * 2.2)), 1, 1];
  return [0, 0, 1, 1];
};
