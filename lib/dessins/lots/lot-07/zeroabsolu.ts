/* 5f4c7022-6de6-4f9d-b691-2a19d04f7c02 — Quelle est la température du zéro absolu, exprimée en degrés Celsius ? → -273,15 °C. Un thermomètre gradué des deux côtés, °C et K, descend de 0 °C (273,15 K) par paliers de cent degrés ; à chaque palier, des particules s'agitent un peu moins, et à −273,15 °C, 0 K, elles ne bougent plus. */
import { proche, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "zeroabsolu";
const TX = 132, HAUT = 22, BAS = 196, LT = 7;
const BX = TX, BY = 209, BR = 11;
const yDe = (c: number) => 40 - c * (150 / 273.15);
// Les paliers : 0, −100, −200 °C, puis le zéro absolu.
const PALIERS = [0, -100, -200, -273.15];
const PX = [230, 262, 294, 326];
const centres = (k: number) => PX.map((x) => [x, yDe(PALIERS[k])]);
const kelvins = (k: number) => PALIERS[k] + 273.15;
// Une direction tirée une fois pour chaque particule, la même sur tous les écrans.
const DIR = Array.from({ length: PALIERS.length * PX.length }, (_, i) => 1.7 + ((i * 2.39996) % 2.6));
export const dessin: Dessin = (P) => {
  // Le thermomètre : le tube et son réservoir.
  P.etape("souffle");
  P.trace(
    [
      [TX - LT, BAS + 3], [TX - LT, HAUT + LT], ...Array.from({ length: 9 }, (_, k) => [TX - LT * Math.cos((k * Math.PI) / 8), HAUT + LT - LT * Math.sin((k * Math.PI) / 8)] as [number, number]),
      [TX + LT, BAS + 3],
    ],
    { pas: 1.8, r: 0.85, c: "encre", t0: 0, t1: 0.3 },
  );
  P.semer((x, y) => Math.hypot(x - BX, y - BY) <= BR || (Math.abs(x - TX) < LT - 2.5 && y > yDe(-273.15) && y < BY), [BX - BR, yDe(-273.15), BX + BR, BY + BR], {
    d: 1.1,
    r: 0.75,
    c: "bleu",
    proba: (x, y) => 0.55 + 0.45 * Math.min(1, Math.hypot(x - BX + 4, y - BY + 4) / 12),
  });
  P.cercle(BX, BY, BR + 1.5, { pas: 1.8, r: 0.85, c: "encre" });
  P.texte(TX - 18, 12, "°C", { police: "sans", gras: true, taille: 13, c: "gris" });
  P.texte(TX + 18, 12, "K", { police: "sans", gras: true, taille: 13, c: "gris" });
  // Les paliers, de 0 °C au zéro absolu.
  PALIERS.forEach((c, k) => {
    const fin = k === PALIERS.length - 1;
    P.etape(fin ? "carillon" : "tic");
    const y = yDe(c), coul = fin ? "rose" : "encre";
    P.ligne(TX - LT - 9, y, TX - LT - 1, y, { pas: 1.6, r: 0.8, c: coul });
    P.ligne(TX + LT + 1, y, TX + LT + 9, y, { pas: 1.6, r: 0.8, c: coul });
    if (k === 0) {
      P.texte(TX - 20, y, "0", { aligne: "right", police: "sans", gras: true, taille: 14, c: "encre" });
      P.texte(TX + 20, y, "273,15", { aligne: "left", police: "sans", gras: true, taille: 14, c: "gris" });
    }
    if (fin) {
      P.texte(TX - 20, y, "−273,15", { aligne: "right", police: "sans", gras: true, taille: 16, c: "rose" });
      P.texte(TX + 20, y, "0", { aligne: "left", police: "sans", gras: true, taille: 16, c: "rose" });
    }
    // Les particules : leur sillage raccourcit avec la température, et disparaît au zéro absolu.
    const L = 18 * (kelvins(k) / 273.15);
    centres(k).forEach(([x, py], j) => {
      const a = DIR[k * PX.length + j];
      if (L > 0.5) P.ligne(x + 6 * Math.cos(a), py + 6 * Math.sin(a), x + (6 + L) * Math.cos(a), py + (6 + L) * Math.sin(a), { pas: 2.4, r: 0.7, c: "gris" });
      P.bille(x, py, 4.4, fin ? "rose" : "bleu", 0);
    });
  });
};
// Chaque particule tremble d'autant plus que son palier est chaud ; au zéro absolu, plus rien.
export const vie: Vie = (p, _i, t) => {
  const k = p.e - 2;
  if (k < 0 || p.x < 190) return [0, 0, 1, 1];
  const j = proche(p.x, p.y, centres(k));
  const A = 2.4 * (kelvins(k) / 273.15), f = k * PX.length + j;
  return [A * Math.sin(t * 7 + f * 1.7), A * Math.cos(t * 9 + f * 2.3), 1, 1];
};
