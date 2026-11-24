/* 54f49c19-64ec-4814-b0b9-8f3a191dc26f — La rétine humaine compte environ 120 millions de bâtonnets. Combien compte-t-elle, environ, de cônes ? → Environ 5 millions. Un dessin par million : 120 bâtonnets, rangée après rangée, puis à côté, un à un, les 5 cônes — le rapport d'environ vingt pour un se voit. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "bioretine";

const COLS = 15, RANGS = 8, PX = 13, PY = 21, X0 = 28, Y0 = 38, H = 13;
const BAS = Y0 + (RANGS - 1) * PY;
const CONES: [number, number][] = Array.from({ length: 5 }, (_, k) => [252 + k * PX * 1.4, BAS]);

// Un bâtonnet : une tige fine sur son noyau ; un cône : effilé vers le haut, posé sur un noyau plus gros.
const CONE = (x: number, y: number) => (px: number, py: number) => py >= y - H + 2 && py <= y && Math.abs(px - x) <= 0.8 + (3.6 * (py - (y - H + 2))) / (H - 2);

export const dessin: Dessin = (P) => {
  // Le décor : la couche de la rétine où tous se tiennent.
  P.ligne(X0 - 10, BAS + 5, CONES[4][0] + 12, BAS + 5, { pas: 3.4, r: 0.55, c: "pale" });
  // Les 120 bâtonnets, quinze par rangée.
  for (let r = 0; r < RANGS; r++) {
    P.etape("tic");
    for (let c = 0; c < COLS; c++) {
      const x = X0 + c * PX, y = Y0 + r * PY;
      P.ligne(x, y - H, x, y - 3, { pas: 1.5, r: 0.85, c: "indigo", t0: (0.15 * c) / COLS });
      P.point(x, y, 1.8, "indigo", (0.15 * c) / COLS);
    }
    if (r === RANGS - 1) P.texte(X0 + ((COLS - 1) * PX) / 2, BAS + 28, "120 M", { police: "sans", gras: true, taille: 16, c: "indigo" });
  }
  // Les 5 cônes, un à un.
  CONES.forEach(([x, y], k) => {
    P.etape(k === 4 ? "carillon" : "goutte");
    P.semer(CONE(x, y - 2), [x - 5, y - H, x + 5, y - 2], { d: 1.05, r: 0.75, c: "rose", t0: 0, t1: 0.1 });
    P.disque(x, y, 2.6, { d: 1, r: 0.75, c: "rose", t0: 0.1, t1: 0.12 });
    if (k === 4) P.texte((CONES[0][0] + CONES[4][0]) / 2, BAS + 28, "5 M", { police: "sans", gras: true, taille: 16, c: "rose" });
  });
};

// Une onde de lumière parcourt les bâtonnets ; les cônes s'allument chacun leur tour.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", vies.tour(CONES.map(([x, y]) => [x, y - H / 2]), { v: 2, ampl: 1.5 })],
  [(p) => p.c === "indigo", vies.vague({ v: 80, ampl: 0.5, large: 200 })],
);
