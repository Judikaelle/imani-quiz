/* 0d88bab2-89c5-49c6-96c3-82827b733ac1 — Comment appelle-t-on les courts segments d'ADN synthétisés de façon discontinue sur le brin retardé lors de la réplication ? → Les fragments d'Okazaki. La fourche de réplication : la double hélice s'ouvre en deux brins ; sur l'un, le nouveau brin file d'un trait vers la fourche ; sur l'autre, il ne peut avancer qu'en s'en éloignant, et se fait en courts morceaux roses. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "adnokazaki";

// La fourche, et la double hélice qui n'est pas encore ouverte, à droite.
const FX = 222, FY = 120, DEMI = 13, PERIODE = 58;
const HAUT = 72, BAS = 168, XG = 26;
const BRAS_HAUT: [number, number][] = [[FX, FY - DEMI], [214, 98], [204, 87], [191, 78], [176, 73], [162, HAUT], [XG - 4, HAUT]];
const BRAS_BAS: [number, number][] = BRAS_HAUT.map(([x, y]): [number, number] => [x, 2 * FY - y]);
// Le brin continu, sous le brin du haut ; les fragments, sur le brin du bas.
const Y_CONTINU = HAUT + 10, Y_FRAG = BAS - 10;
const FRAGMENTS: [number, number][] = [[XG, 58], [66, 98], [106, 138], [146, 178]];

/** Un brin neuf, avec sa pointe au bout où il grandit (son extrémité 3'). */
const brin = (P: Pinceau, x0: number, x1: number, y: number, vers: 1 | -1, c: Couleur) => {
  const [a, b] = vers === 1 ? [x0, x1] : [x1, x0];
  P.ligne(a, y, b, y, { pas: 1.5, r: 1.05, c, t0: 0, t1: 0.25 });
  for (const s of [-1, 1]) P.ligne(b, y, b - vers * 5.5, y + s * 4.5, { pas: 1.1, r: 0.95, c, t0: 0.25, t1: 0.3 });
};

export const dessin: Dessin = (P) => {
  // Le décor : les barreaux de l'hélice, là où les deux brins s'écartent.
  for (let x = FX + 5; x <= 344; x += 5.5) {
    const h = DEMI * Math.cos(((x - FX) * 2 * Math.PI) / PERIODE);
    if (Math.abs(h) > 4) P.ligne(x, FY - h + Math.sign(h) * 2.5, x, FY + h - Math.sign(h) * 2.5, { pas: 2.4, r: 0.55, c: "pale" });
  }
  // L'ADN à copier : la double hélice, puis ses deux brins séparés par la fourche.
  P.etape("souffle");
  for (const s of [-1, 1]) {
    const helice = Array.from({ length: 61 }, (_, k): [number, number] => {
      const x = FX + (k * (344 - FX)) / 60;
      return [x, FY + s * DEMI * Math.cos(((x - FX) * 2 * Math.PI) / PERIODE)];
    });
    P.trace(helice, { pas: 1.6, r: 0.95, c: "encre", t0: 0, t1: 0.3 });
    P.trace(s === -1 ? BRAS_HAUT : BRAS_BAS, { pas: 1.6, r: 0.95, c: "encre", t0: 0, t1: 0.3 });
  }
  P.texte(XG - 14, HAUT, "3'", { police: "sans", gras: true, taille: 12, c: "gris" });
  P.texte(XG - 14, BAS, "5'", { police: "sans", gras: true, taille: 12, c: "gris" });
  // Le brin avancé : d'un trait, dans le sens de la fourche.
  P.etape("goutte");
  brin(P, XG, 182, Y_CONTINU, 1, "bleu");
  // Le brin retardé : à rebours de la fourche, donc par morceaux.
  FRAGMENTS.forEach(([x0, x1], k) => {
    const fin = k === FRAGMENTS.length - 1;
    P.etape(fin ? "carillon" : "goutte");
    brin(P, x0, x1, Y_FRAG, -1, "rose");
    if (fin) P.texte(102, BAS + 30, "Okazaki", { police: "sans", gras: true, taille: 18, c: "rose" });
  });
};

// Les fragments se posent tour à tour, du plus ancien au plus neuf ; le brin
// continu file vers la fourche.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", vies.tour(FRAGMENTS.map(([a, b]): [number, number] => [(a + b) / 2, Y_FRAG]), { v: 2.2, ampl: 1.6 })],
  [(p) => p.c === "bleu", vies.vague({ v: 70, long: 200, ampl: 0.8, large: 120 })],
);
