/* 920a7c20-7aab-4772-b33b-30ba2961f190 — Quel sport de glisse hivernal se pratique allongé sur le dos, les pieds en avant, sur une piste de glace ? → La luge. Deux descentes sur la même pente : en skeleton, à plat ventre et la tête devant ; en luge, sur le dos et les pieds devant. */
import { forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "sportluge";

// Deux couloirs parallèles qui descendent vers la droite.
const X0 = 20, X1 = 340, PENTE = 46 / 320;
const A = Math.atan(PENTE), CA = Math.cos(A), SA = Math.sin(A);
const HAUT = 66, BAS = 156;
const yPiste = (y0: number, x: number) => y0 + (x - X0) * PENTE;
const XC = 214;

/** Un repère couché sur la pente : u le long de la descente, v vers le haut (négatif). */
const repere = (y0: number) => {
  const cy = yPiste(y0, XC);
  const monde = (u: number, v: number): [number, number] => [XC + u * CA - v * SA, cy + u * SA + v * CA];
  const local = (x: number, y: number): [number, number] => {
    const [dx, dy] = [x - XC, y - cy];
    return [dx * CA + dy * SA, -dx * SA + dy * CA];
  };
  return { monde, local, cy };
};

/** Une forme donnée dans le repère couché, lue par son contour. */
function couche(P: Pinceau, y0: number, dedans: (u: number, v: number) => boolean, c: Couleur) {
  const { local, cy } = repere(y0);
  forme(P, (x, y) => dedans(...local(x, y)), [XC - 80, cy - 52, XC + 82, cy + 16], c, {
    d: 1.2,
    r: 0.75,
    fond: 0.3,
    e: 2,
    t: (x) => (0.25 * (x - XC + 80)) / 160,
  });
}

const ellipse = (u: number, v: number, cu: number, cv: number, ru: number, rv: number) => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 <= 1;
const barreDe = (u: number, v: number, a: readonly [number, number], b: readonly [number, number], e: number) => {
  const [du, dv] = [b[0] - a[0], b[1] - a[1]];
  const k = Math.max(0, Math.min(1, ((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv)));
  return Math.hypot(u - a[0] - k * du, v - a[1] - k * dv) <= e;
};

// Le skeleton : une planche plate, la personne à plat ventre, la tête devant, le menton levé.
const PLATEAU = (u: number, v: number) => u >= -40 && u <= 42 && v >= -9 && v <= -4;
const SKELETON = (u: number, v: number) =>
  ellipse(u, v, 60, -22, 9.5, 9) || // la tête, devant, levée
  ellipse(u, v, 69, -18, 3.2, 2.4) || // le nez, vers la glace
  barreDe(u, v, [44, -16], [52, -19], 4.5) || // le cou
  ellipse(u, v, 20, -16, 26, 7.5) || // le buste, à plat
  barreDe(u, v, [-4, -14], [-58, -13], 4.6) || // les jambes, derrière
  barreDe(u, v, [-62, -12], [-66, -4], 3); // les pieds, pointes vers la glace

// La luge : des patins qui se relèvent devant, la personne sur le dos, les pieds devant.
const LUGE = (u: number, v: number) =>
  ellipse(u, v, -58, -24, 9.5, 9) || // la tête, derrière, juste levée
  barreDe(u, v, [-50, -19], [-43, -17], 4.5) || // le cou
  ellipse(u, v, -20, -16, 26, 7.5) || // le buste, sur le dos
  barreDe(u, v, [4, -14], [58, -13], 4.6) || // les jambes, devant
  barreDe(u, v, [60, -14], [67, -25], 3); // les pieds, pointes vers le ciel

function luge(P: Pinceau, y0: number, c: Couleur) {
  const { monde } = repere(y0);
  // Le siège, puis les patins qui remontent vers l'avant.
  couche(P, y0, (u, v) => u >= -40 && u <= 30 && v >= -9 && v <= -5, c);
  P.trace([monde(-42, -1), monde(48, -1), monde(60, -4), monde(66, -12)], { pas: 1.4, r: 0.8, c });
  for (const u of [-30, 0, 24]) P.ligne(...monde(u, -5), ...monde(u, -1), { pas: 1, r: 0.7, c });
}

function skeleton(P: Pinceau, y0: number, c: Couleur) {
  const { monde } = repere(y0);
  couche(P, y0, PLATEAU, c);
  P.ligne(...monde(-40, -1.5), ...monde(42, -1.5), { pas: 1.4, r: 0.8, c });
}

// Les traits de vitesse, derrière chaque engin.
function vitesse(P: Pinceau, y0: number) {
  const { monde } = repere(y0);
  for (const v of [-6, -16, -26]) P.ligne(...monde(-112 - v * 0.6, v), ...monde(-80, v), { pas: 2.6, r: 0.6, c: "pale" });
}

export const dessin: Dessin = (P) => {
  // Le décor : la même piste, deux fois.
  for (const y0 of [HAUT, BAS]) P.ligne(X0, y0, X1, yPiste(y0, X1), { pas: 3.2, r: 0.65, c: "pale" });

  // Le skeleton : l'engin, puis la personne à plat ventre, la tête vers le bas de la pente.
  P.etape("goutte");
  skeleton(P, HAUT, "gris");
  vitesse(P, HAUT);
  P.etape("goutte");
  couche(P, HAUT, SKELETON, "gris");
  P.point(...repere(HAUT).monde(64, -24), 1.5, "encre"); // l'œil regarde devant
  P.texte(26, 40, "skeleton", { aligne: "left", police: "sans", gras: true, taille: 17, c: "gris" });

  // La luge : l'engin, puis la personne sur le dos, les pieds en avant.
  P.etape("goutte");
  luge(P, BAS, "encre");
  vitesse(P, BAS);
  P.etape("carillon");
  couche(P, BAS, LUGE, "rose");
  P.point(...repere(BAS).monde(-60, -28), 1.5, "encre"); // l'œil regarde le ciel
  P.texte(26, 132, "luge", { aligne: "left", police: "sans", gras: true, taille: 19, c: "rose" });
};

// Les deux engins filent sur la pente : un va-et-vient le long de la descente, chacun à son rythme.
const glisse = (phase: number): Vie => (_p, _i, t) => {
  const s = 3.2 * Math.sin(t * 1.6 + phase);
  return [s * CA, s * SA, 1, 1];
};
export const vie: Vie = vies.selon(
  [(p) => p.e === 1 || p.e === 2, glisse(0)],
  [(p) => p.e === 3 || p.e === 4, glisse(1.9)],
);
