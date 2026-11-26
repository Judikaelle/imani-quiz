/* 39acafb0-bbad-4a82-b5fb-dfd66e153611 — Quelle dynastie chinoise a fait construire la majeure partie de la Grande Muraille de Chine visible aujourd'hui ? → La dynastie Ming. La muraille de briques serpente sur la crête, d'une tour de guet à l'autre ; ses créneaux s'allument en rose avec « Ming, 1368-1644 ». */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "murailleming";

// La crête : trois sommets, une tour sur chacun.
const crete = (x: number) =>
  228 - 70 * Math.exp(-(((x - 70) / 45) ** 2)) - 120 * Math.exp(-(((x - 190) / 55) ** 2)) - 80 * Math.exp(-(((x - 305) / 40) ** 2));
const X0 = 18, X1 = 342;
const H = 16; // la hauteur du mur, en quatre assises
const TOURS = [70, 190, 305];
const TL = 14, TH = 34; // demi-largeur et hauteur d'une tour
const dansTour = (x: number) => TOURS.some((t) => Math.abs(x - t) <= TL);

export const dessin: Dessin = (P) => {
  // Le décor : la montagne sous la muraille, serrée sous la crête, clairsemée plus bas.
  P.semer((x, y) => y > crete(x) + 3 && y < 230, [X0 - 6, 90, X1 + 6, 230], {
    d: 2.4,
    r: 0.6,
    c: "pale",
    proba: (x, y) => 0.08 + 0.9 * Math.exp(-(y - crete(x)) / 10),
  });

  // Le mur de briques : les assises suivent la pente, les joints alternent d'une assise à l'autre.
  P.etape("souffle");
  const t = (x: number) => (0.4 * (x - X0)) / (X1 - X0);
  for (let k = 0; k <= 4; k++)
    for (let x = X0; x <= X1; x += 1.5) if (!dansTour(x)) P.point(x, crete(x) - k * (H / 4), k === 0 || k === 4 ? 0.85 : 0.6, "encre", t(x));
  for (let k = 0; k < 4; k++)
    for (let x = X0 + (k % 2 ? 4.5 : 0); x <= X1; x += 9)
      if (!dansTour(x)) for (let j = 1; j <= 2; j++) P.point(x, crete(x) - k * (H / 4) - j * (H / 12), 0.55, "encre", t(x));

  // Trois tours de guet, une par une.
  TOURS.forEach((tx) => {
    P.etape("goutte");
    const pied = crete(tx), haut = pied - TH;
    P.semer(
      (x, y) => Math.abs(x - tx) <= TL && y >= haut && y <= crete(x),
      [tx - TL, haut, tx + TL, pied + 12],
      {
        d: 1.4,
        r: (x) => (x > tx ? 0.85 : 0.6),
        c: "encre",
        proba: (x, y) => (Math.abs(x - tx) > TL - 2 || y < haut + 2 || Math.abs(y - (haut + 8)) < 0.8 ? 1 : x > tx + 4 ? 0.45 : 0.18),
      },
    );
    // La porte, en arc.
    P.semer((x, y) => Math.abs(x - tx) <= 4 && y <= pied && (y >= pied - 9 || (x - tx) ** 2 + (y - (pied - 9)) ** 2 <= 16), [tx - 4, pied - 13, tx + 4, pied], {
      d: 0.9,
      r: 0.7,
      c: "encre",
    });
  });

  // La réponse : les créneaux, de bout en bout, et la dynastie.
  P.etape("carillon");
  for (let x = X0; x <= X1 - 3; x += 7) {
    const sur = dansTour(x) || dansTour(x + 3.5);
    const base = sur ? crete(TOURS.find((tx) => Math.abs(x + 1.75 - tx) <= TL + 4) ?? x) - TH : crete(x + 1.75) - H;
    for (let a = 0; a <= 3.5; a += 1.2) for (let b = 0; b <= 4; b += 1.3) P.point(x + a, base - b, 0.7, "rose", t(x) * 0.8);
  }
  P.texte(72, 38, "Ming", { police: "titre", taille: 34, c: "rose" });
  P.texte(72, 70, "1368-1644", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Un signal court de créneau en créneau, d'une tour à l'autre.
export const vie: Vie = vies.vague({ filtre: (p) => p.c === "rose", v: 70, ampl: 0.8, large: 300 });
