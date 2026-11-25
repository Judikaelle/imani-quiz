/* 61bad35e-e3aa-4d80-8d10-43f5e2c45e5b — Quel est le seul non-métal liquide à température ambiante ? → Le brome. Les 118 cases du tableau périodique, et deux seulement qui sont liquides : le mercure, gris, dans une fiole, puis le brome, brun-rouge, dans une fiole pleine de ses vapeurs. */
import { forme, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "chimiebrome";
const C = 12, X0 = 72, Y0 = 10;
// Les cases, rang par rang : 2, 8, 8, 18, 18, puis 17 et 17 (la case des terres rares est en bas), et les deux lignes de 15.
const COLONNES: number[][] = [
  [0, 17],
  [0, 1, 12, 13, 14, 15, 16, 17],
  [0, 1, 12, 13, 14, 15, 16, 17],
  Array.from({ length: 18 }, (_, k) => k),
  Array.from({ length: 18 }, (_, k) => k),
  Array.from({ length: 18 }, (_, k) => k).filter((k) => k !== 2),
  Array.from({ length: 18 }, (_, k) => k).filter((k) => k !== 2),
];
const CASES: [number, number][] = [
  ...COLONNES.flatMap((cols, r) => cols.map((k): [number, number] => [X0 + k * C, Y0 + r * C])),
  ...[0, 1].flatMap((r) => Array.from({ length: 15 }, (_, k): [number, number] => [X0 + (k + 2) * C, Y0 + 7.5 * C + r * C])),
];
const HG: [number, number] = [X0 + 11 * C, Y0 + 5 * C];
const BR: [number, number] = [X0 + 16 * C, Y0 + 3 * C];
// Deux fioles, sous le tableau : la même verrerie, deux liquides.
const FIOLE_HG = 118, FIOLE_BR = 262, HAUT = 156, BAS = 228, NIVEAU = 206;
const largeur = (y: number) => (y < HAUT + 18 ? 6 : 6 + ((y - HAUT - 18) / (BAS - HAUT - 18)) * 24);
const dansFiole = (cx: number) => (x: number, y: number) => y > HAUT && y < BAS && Math.abs(x - cx) < largeur(y);
const fiole = (P: Pinceau, cx: number) =>
  P.trace(
    [
      [cx - 6, HAUT],
      [cx - 6, HAUT + 18],
      [cx - 30, BAS],
      [cx + 30, BAS],
      [cx + 6, HAUT + 18],
      [cx + 6, HAUT],
    ],
    { pas: 1.5, r: 0.8, c: "encre" },
  );
const liquide = (P: Pinceau, cx: number, c: Couleur) => {
  forme(P, (x, y) => dansFiole(cx)(x, y) && y > NIVEAU, [cx - 30, NIVEAU, cx + 30, BAS], c, { d: 1.2, fond: 0.55, r: 0.75 });
  P.ligne(cx - largeur(NIVEAU) + 1, NIVEAU, cx + largeur(NIVEAU) - 1, NIVEAU, { pas: 1.3, r: 0.8, c });
};
const caseLiquide = (P: Pinceau, [x, y]: [number, number], c: Couleur, vers: number) => {
  P.semer(() => true, [x + 1.5, y + 1.5, x + C - 1.5, y + C - 1.5], { d: 1.1, r: 0.6, c });
  P.trace(rect(x, y, x + C, y + C), { ferme: true, pas: 1.4, r: 0.6, c });
  P.ligne(x + C / 2, y + C + 3, vers, HAUT - 5, { pas: 3, r: 0.6, c: "gris" });
};

export const dessin: Dessin = (P) => {
  // Le décor : les 118 cases du tableau périodique.
  for (const [x, y] of CASES) P.trace(rect(x + 0.6, y + 0.6, x + C - 0.6, y + C - 0.6), { ferme: true, pas: 1.7, r: 0.6, c: "pale" });
  // Le mercure, un métal : l'un des deux.
  P.etape("goutte");
  caseLiquide(P, HG, "gris", FIOLE_HG);
  fiole(P, FIOLE_HG);
  liquide(P, FIOLE_HG, "gris");
  P.texte(FIOLE_HG - 40, 214, "Hg", { police: "sans", gras: true, taille: 16, c: "gris", aligne: "right" });
  // Le brome : l'autre, et le seul non-métal ; brun-rouge, il fume.
  P.etape("carillon");
  caseLiquide(P, BR, "rouge", FIOLE_BR);
  fiole(P, FIOLE_BR);
  liquide(P, FIOLE_BR, "rouge");
  P.semer((x, y) => dansFiole(FIOLE_BR)(x, y) && y < NIVEAU - 2 && Math.abs(x - FIOLE_BR) < largeur(y) - 2, [FIOLE_BR - 30, HAUT, FIOLE_BR + 30, NIVEAU], {
    d: 2.2,
    r: 0.6,
    c: "rouge",
    proba: (_x, y) => 0.15 + 0.75 * ((y - HAUT) / (NIVEAU - HAUT)) ** 1.5,
  });
  P.texte(FIOLE_BR - 40, 214, "Br", { police: "sans", gras: true, taille: 16, c: "rose", aligne: "right" });
};

// Les vapeurs tournent doucement dans la fiole du brome ; les deux liquides ondulent en surface.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 0 || p.y < HAUT) return [0, 0, 1, 1];
  const cx = p.x < 190 ? FIOLE_HG : FIOLE_BR;
  if (!dansFiole(cx)(p.x, p.y)) return [0, 0, 1, 1];
  if (p.y < NIVEAU - 1) return [1.6 * Math.sin(t * 1.3 + p.y * 0.08), 1.2 * Math.sin(t * 1.1 + p.x * 0.08), 1, 1];
  const prof = Math.max(0, 1 - (p.y - NIVEAU) / 10);
  return [0, prof * 0.9 * Math.sin(t * 2.2 + (p.x - cx) * 0.18), 1, 1];
};
