/* 87fce39a-762d-422b-9fa7-2f84272f8460 — Quel pays d'Afrique compte davantage de pyramides antiques que l'Égypte, avec plus de 200 encore debout ? → Le Soudan. Une pyramide par point de dessin, rangées de dix : 120 pyramides égyptiennes, larges, et 20 en pâle pour aller jusqu'à 140 ; puis les 230 du Soudan, plus petites et plus pointues, montent deux fois plus haut. */
import { dansPoly, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "pyramidessoudan";

const SOL = 206, PAS_Y = 8.2, PAS_X = 12, PAR_RANG = 10;
const EGYPTE = { x: 100, n: 120, enPlus: 20 };
const SOUDAN = { x: 256, n: 230 };
if (SOUDAN.n % PAR_RANG || EGYPTE.n % PAR_RANG || EGYPTE.enPlus % PAR_RANG) throw new Error("pyramidessoudan : des rangées pleines");

/** Le centre de la base de la k-ième pyramide d'une colonne, rangée par rangée depuis le sol. */
const place = (cx: number, k: number): [number, number] => [cx + (k % PAR_RANG - (PAR_RANG - 1) / 2) * PAS_X, SOL - Math.floor(k / PAR_RANG) * PAS_Y];

// Égyptienne : large, une pente d'environ 52° ; nubienne : plus petite, plus pointue, environ 70°.
const LARGE = { demi: 4.8, haut: 6.1 }, POINTUE = { demi: 2.6, haut: 7.2 };

function pyramide(P: Pinceau, [x, y]: [number, number], { demi, haut }: { demi: number; haut: number }, c: Couleur, plein: boolean, t: number) {
  const tri = [[x - demi, y], [x, y - haut], [x + demi, y]];
  P.trace(tri as [number, number][], { ferme: true, pas: plein ? 1.3 : 1.6, r: plein ? 0.58 : 0.5, c, t0: t, t1: t + 0.05 });
  // La face à l'ombre, à droite : quelques grains de plus.
  if (plein) P.semer((px, py) => px > x && dansPoly(px, py, tri), [x, y - haut, x + demi, y], { d: 1.35, r: 0.5, c, t: () => t + 0.05 });
}

export const dessin: Dessin = (P) => {
  // Le décor : le sable.
  P.ligne(30, SOL + 2, 330, SOL + 2, { pas: 3.4, r: 0.6, c: "pale" });
  // Les pyramides d'Égypte, dix par rangée : 120.
  for (let r = 0; r < EGYPTE.n / PAR_RANG; r++) {
    P.etape("tic");
    for (let j = 0; j < PAR_RANG; j++) pyramide(P, place(EGYPTE.x, r * PAR_RANG + j), LARGE, "orange", true, 0.012 * j);
    if (r === 0) P.texte(EGYPTE.x, 226, "Égypte", { police: "sans", gras: true, taille: 16, c: "orange" });
  }
  // Et vingt de plus, en pâle : on en compte de 120 à 140.
  P.etape("goutte");
  for (let k = EGYPTE.n; k < EGYPTE.n + EGYPTE.enPlus; k++) pyramide(P, place(EGYPTE.x, k), LARGE, "gris", false, 0.006 * (k - EGYPTE.n));
  // Les pyramides du Soudan, dix par rangée : 230, la dernière rangée au carillon.
  const rangs = SOUDAN.n / PAR_RANG;
  for (let r = 0; r < rangs; r++) {
    P.etape(r === rangs - 1 ? "carillon" : "tic");
    for (let j = 0; j < PAR_RANG; j++) pyramide(P, place(SOUDAN.x, r * PAR_RANG + j), POINTUE, "rose", true, 0.012 * j);
    if (r === rangs - 1) P.texte(SOUDAN.x, 226, "Soudan", { police: "sans", gras: true, taille: 16, c: "rose" });
  }
};

// Le soleil glisse sur la colonne du Soudan, de rangée en rangée ; les vingt pyramides incertaines vacillent.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", vies.vague({ axe: "y", v: 55, ampl: 0.55, large: 70, long: 240 })],
  [(p) => p.c === "gris" && p.e > 0, (_p, _i, t) => [0, 0, 1, 0.55 + 0.45 * Math.cos(t * 1.6)]],
);
