/* e9ead7c2-182b-47ca-b54a-8adc434a0113 — Avant d'être détourné en outil de biotechnologie, le système CRISPR est un mécanisme naturel de défense immunitaire trouvé chez quels organismes ? → Les bactéries et les archées, contre les bactériophages et plasmides envahisseurs. La première fois, un bactériophage injecte son ADN et la bactérie en garde un fragment dans le sien ; la fois suivante, le même envahisseur est reconnu et son ADN coupé. */
import { poly, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "biocrispr";

const XS = [92, 268], YB = 156, LX = 72, RY = 32;
const YADN = YB + 14, ADNX = 46, ADNY = 9;
// Le fragment gardé : un arc du chromosome, en haut à droite.
const ARC = [-1.25, -0.45];
const TETE = 70;

// La bactérie : une gélule au bord net, le dedans clairsemé.
const dansGelule = (cx: number) => (x: number, y: number) => {
  const dx = Math.max(0, Math.abs(x - cx) - (LX - RY));
  return dx * dx + (y - YB) ** 2 <= RY * RY;
};
const bacterie = (P: Pinceau, cx: number) => {
  const dedans = dansGelule(cx);
  P.semer(dedans, [cx - LX, YB - RY, cx + LX, YB + RY], {
    d: 1.5,
    r: 0.7,
    c: "vert",
    proba: (x, y) => (!dedans(x + 2.6, y) || !dedans(x - 2.6, y) || !dedans(x, y + 2.6) || !dedans(x, y - 2.6) ? 1 : 0.1),
    t: (x) => (0.3 * (x - cx + LX)) / (2 * LX),
  });
};
// Son chromosome, une boucle d'ADN.
const chromosome = (P: Pinceau, cx: number, avecFragment: boolean) => {
  for (let j = 0; j < 90; j++) {
    const a = -Math.PI + (2 * Math.PI * j) / 90;
    const garde = a > ARC[0] && a < ARC[1];
    if (garde && avecFragment) continue;
    P.point(cx + ADNX * Math.cos(a), YADN + ADNY * Math.sin(a), 0.8, "encre", 0.2 + 0.1 * (j / 90));
  }
};
const fragment = (P: Pinceau, cx: number, t0: number) => {
  for (let j = 0; j <= 14; j++) {
    const a = ARC[0] + ((ARC[1] - ARC[0]) * j) / 14;
    P.point(cx + ADNX * Math.cos(a), YADN + ADNY * Math.sin(a), 1.3, "rouge", t0 + 0.01 * j);
  }
};
// Le bactériophage : une tête à six pans, une queue, des pattes posées sur la bactérie.
const phage = (P: Pinceau, cx: number) => {
  P.trace(poly(6, cx, TETE, 15, Math.PI / 6), { ferme: true, pas: 1.4, r: 0.85, c: "rouge", t0: 0, t1: 0.15 });
  P.semer((x, y) => Math.hypot(x - cx, y - TETE) < 11, [cx - 12, TETE - 12, cx + 12, TETE + 12], { d: 2.6, r: 0.6, c: "rouge" });
  for (const s of [-1.6, 1.6]) P.ligne(cx + s, TETE + 15, cx + s, YB - RY - 9, { pas: 1.5, r: 0.75, c: "rouge", t0: 0.1, t1: 0.2 });
  P.ligne(cx - 6, YB - RY - 9, cx + 6, YB - RY - 9, { pas: 1.5, r: 0.8, c: "rouge" });
  for (const s of [-1, 1]) P.trace([[cx + 5 * s, YB - RY - 9], [cx + 13 * s, YB - RY - 4], [cx + 15 * s, YB - RY + 1]], { pas: 1.5, r: 0.7, c: "rouge", t0: 0.15, t1: 0.25 });
};
// L'ADN injecté : un brin qui ondule sous le point d'entrée.
const brin = (x: number, u: number): [number, number] => [x - 14 + 28 * u, YB - RY + 12 + 4 * Math.sin(u * 4 * Math.PI)];

// Les ciseaux de Cas, en rose, ouverts sous la coupure du brin.
const CIS: [number, number] = [XS[1], YB - RY + 20];
const K = 1.4;

export const dessin: Dessin = (P) => {
  P.texte(XS[0], 222, "1re fois", { police: "sans", gras: true, taille: 13, c: "gris" });
  P.texte(XS[1], 222, "2e fois", { police: "sans", gras: true, taille: 13, c: "gris" });
  // La première fois : la bactérie, son ADN.
  P.etape("souffle");
  bacterie(P, XS[0]);
  chromosome(P, XS[0], true);
  // Un bactériophage se pose et injecte son ADN.
  P.etape("goutte");
  phage(P, XS[0]);
  for (let j = 0; j <= 30; j++) P.point(...brin(XS[0], j / 30), 0.9, "rouge", 0.2 + 0.006 * j);
  // La bactérie en garde un fragment dans le sien.
  P.etape("goutte");
  fragment(P, XS[0], 0);
  // La fois suivante : la même bactérie, le fragment toujours là.
  P.etape("souffle");
  bacterie(P, XS[1]);
  chromosome(P, XS[1], true);
  fragment(P, XS[1], 0.25);
  P.etape("goutte");
  phage(P, XS[1]);
  // Reconnu : son ADN est coupé en deux.
  P.etape("carillon");
  for (let j = 0; j <= 30; j++) {
    const u = j / 30;
    if (Math.abs(u - 0.5) < 0.1) continue;
    const [x, y] = brin(XS[1], u);
    P.point(x + (u < 0.5 ? -5 : 5), y, 0.9, "rouge", 0.02 * j);
  }
  // Les ciseaux : deux lames croisées qui montent vers la coupure, deux anneaux en bas.
  const [sx, sy] = CIS;
  for (const s of [-1, 1]) {
    P.ligne(sx + 4.5 * K * s, sy + 6 * K, sx - 5 * K * s, sy - 10 * K, { pas: 0.9, r: 0.85, c: "rose" });
    P.cercle(sx + 6.5 * K * s, sy + 9 * K, 2.8 * K, { pas: 1.1, r: 0.75, c: "rose" });
  }
};

// Les ciseaux claquent autour de leur axe ; les deux fragments gardés luisent ensemble.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") {
    const lame = (p.x - CIS[0]) * (p.y - CIS[1]) < 0 ? 1 : -1;
    const a = lame * 0.14 * Math.max(0, Math.sin(t * 3.2));
    const [dx, dy] = [p.x - CIS[0], p.y - CIS[1]];
    return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
  }
  if (p.c === "rouge" && p.y > YB - 10) return [0, 0, 1 + 0.4 * Math.max(0, Math.sin(t * 2)), 1];
  return [0, 0, 1, 1];
};
