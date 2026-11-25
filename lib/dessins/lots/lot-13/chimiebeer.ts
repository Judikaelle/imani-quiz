/* 90b0f04d-b883-4aad-9ed3-9db03bcd9b9e — Quelle loi physique relie l'absorbance d'une solution à sa concentration, base de la technique de spectrophotométrie en chimie analytique ? → La loi de Beer-Lambert. Trois cuves traversées par le même faisceau de huit rayons : deux fois, puis trois fois plus de molécules, et la lumière qui ressort tombe de moitié à chaque cran — 4, puis 2, puis 1 rayon. */
import { rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimiebeer";

// Trois rangées : une cuve chacune, de plus en plus concentrée.
const RANGS = [52, 120, 188];
const CX0 = 140, CX1 = 204, DEMI = 25;
const ECART = 4.6;
const decalage = (i: number) => (i - 3.5) * ECART;
// Huit rayons entrent ; il en ressort 4, 2, puis 1 (l'absorbance double, la lumière se divise par deux).
const PASSANTS = [[1, 3, 5, 7], [2, 6], [4]];
// Les molécules, posées par une suite régulière (R2) : 5, 10, puis 15.
const molecules = (n: number, y: number): [number, number][] =>
  Array.from({ length: n }, (_, k): [number, number] => [
    CX0 + 8 + 48 * ((0.21 + 0.7549 * (k + 1)) % 1),
    y - DEMI + 7 + (2 * DEMI - 14) * ((0.43 + 0.5698 * (k + 1)) % 1),
  ]);
const MOLECULES = RANGS.map((y, r) => molecules(5 * (r + 1), y));

export const dessin: Dessin = (P) => {
  // Le décor : les trois cuves vides.
  for (const y of RANGS) P.trace(rect(CX0, y - DEMI, CX1, y + DEMI), { ferme: true, pas: 2.2, r: 0.7, c: "gris" });
  // Le faisceau qui entre : huit rayons par cuve.
  P.etape("souffle");
  for (const y of RANGS)
    for (let i = 0; i < 8; i++) P.ligne(26, y + decalage(i), CX0 - 4, y + decalage(i), { pas: 2.6, r: 0.85, c: "orange", t0: 0, t1: 0.25 });
  RANGS.forEach((y, r) => {
    // La solution : 5, 10, puis 15 molécules.
    P.etape("souffle");
    for (const [x, my] of MOLECULES[r]) P.bille(x, my, 2.8, "violet", 0.25 * P.rng());
    // Ce qui ressort : la moitié, le quart, le huitième.
    P.etape(r === 2 ? "carillon" : "goutte");
    for (const i of PASSANTS[r]) P.ligne(CX1 + 4, y + decalage(i), 334, y + decalage(i), { pas: 2.6, r: 0.85, c: "orange", t0: 0, t1: 0.25 });
  });
};

// La lumière court le long des rayons ; les molécules s'agitent, chacune à sa place.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "orange") {
    const u = p.x - (((t * 110) % 400) - 30);
    return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 120), 1];
  }
  if (p.c === "violet") {
    const r = RANGS.findIndex((y) => Math.abs(p.y - y) <= DEMI);
    let k = 0, m = Infinity;
    MOLECULES[r].forEach(([x, y], j) => {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < m) [m, k] = [d, j];
    });
    return [0.9 * Math.sin(t * 2.7 + k * 1.9 + r), 0.9 * Math.cos(t * 2.3 + k * 2.6), 1, 1];
  }
  return [0, 0, 1, 1];
};
