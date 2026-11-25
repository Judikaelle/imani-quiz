/* fdbe4419-aeca-416c-a7b9-46f26e458e64 — À quelle température approximative l'azote devient-il liquide, sous pression atmosphérique normale ? → Environ -196 °C. Un thermomètre gradué du zéro absolu (le haut du réservoir) à la glace fondante (la graduation du haut) : sa colonne ne monte qu'à 77 K, soit −195,8 °C, au niveau de l'azote liquide qui fume dans son vase, à côté. */
import { borne, forme, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimieazote";
// L'échelle, en kelvins : 0 K en haut du réservoir, 273,15 K (0 °C) à la graduation du haut.
const TX = 140, ZERO = 198, GLACE = 40;
const yDe = (k: number) => ZERO - ((ZERO - GLACE) * k) / 273.15;
const NIVEAU = yDe(77.35);
// Le vase de l'azote liquide.
const VX0 = 222, VX1 = 290, VHAUT = 112, VBAS = 214;

export const dessin: Dessin = (P) => {
  // Le décor : la table sous le vase, et les graduations.
  P.ligne(200, VBAS + 2, 320, VBAS + 2, { pas: 3.4, r: 0.6, c: "pale" });
  for (let k = 0; k <= 10; k++) {
    const y = ZERO - ((ZERO - GLACE) * k) / 10;
    P.ligne(TX + 10, y, TX + (k % 5 ? 16 : 21), y, { pas: 1.6, r: 0.5, c: "gris" });
  }
  // Le thermomètre : son tube et son réservoir.
  P.etape("souffle");
  forme(P, (x, y) => (Math.abs(x - TX) <= 7 && y >= 28 && y <= ZERO + 4) || Math.hypot(x - TX, y - 28) <= 7 || Math.hypot(x - TX, y - 212) <= 13, [TX - 14, 20, TX + 14, 226], "encre", {
    d: 1.6,
    fond: 0,
    r: 0.6,
  });
  // L'azote liquide dans son vase, qui fume.
  P.etape("souffle");
  P.trace(rect(VX0, VHAUT, VX1, VBAS), { ferme: true, pas: 1.6, r: 0.8, c: "encre" });
  P.trace([[VX0 + 5, VHAUT], [VX0 + 5, VBAS - 5], [VX1 - 5, VBAS - 5], [VX1 - 5, VHAUT]], { pas: 2, r: 0.5, c: "gris" });
  forme(P, (x, y) => x > VX0 + 6 && x < VX1 - 6 && y > NIVEAU && y < VBAS - 6, [VX0 + 6, NIVEAU, VX1 - 6, VBAS - 6], "bleu", { d: 1.5, fond: 0.3 });
  // Sa brume froide, qui déborde.
  P.etape("souffle");
  const MX = (VX0 + VX1) / 2;
  const brume = (x: number, y: number) =>
    (Math.hypot((x - MX) / 42, (y - (VHAUT - 4)) / 13) < 1 && !(Math.abs(x - MX) < 30 && y > VHAUT + 1)) ||
    Math.hypot((x - (VX0 - 7)) / 7, (y - (VHAUT + 14)) / 18) < 1 ||
    Math.hypot((x - (VX1 + 7)) / 7, (y - (VHAUT + 14)) / 18) < 1 ||
    (x > VX0 + 7 && x < VX1 - 7 && y > VHAUT && y < NIVEAU - 3);
  P.semer(brume, [VX0 - 16, VHAUT - 18, VX1 + 16, NIVEAU], {
    d: 2,
    r: (_x, y) => (y < VHAUT ? 0.75 : 0.6),
    c: "pale",
    proba: (_x, y) => (y < VHAUT + 4 ? 0.85 : 0.35),
  });
  // La colonne ne monte qu'à 77 K : −195,8 °C, au niveau de l'azote.
  P.etape("carillon");
  P.disque(TX, 212, 10, { d: 1.1, r: 0.7, c: "bleu" });
  P.semer((x, y) => Math.abs(x - TX) <= 3.6 && y >= NIVEAU && y <= 204, [TX - 4, NIVEAU, TX + 4, 204], { d: 1.1, r: 0.7, c: "bleu", t: (_x, y) => (0.35 * (204 - y)) / (204 - NIVEAU) });
  P.ligne(TX + 24, NIVEAU, VX0 - 3, NIVEAU, { pas: 3.2, r: 0.7, c: "rose", t0: 0.35, t1: 0.5 });
  P.texte(TX - 18, NIVEAU, "−195,8 °C", { police: "sans", gras: true, taille: 16, c: "rose", aligne: "right" });
  P.texte(VX1 + 8, NIVEAU, "77 K", { police: "sans", gras: true, taille: 15, c: "gris", aligne: "left" });
};

// Les vapeurs froides montent du vase et retombent par-dessus le bord ; la colonne reste figée.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "pale" || p.e === 0) return [0, 0, 1, 1];
  // Au-dessus du bord, la brume monte et s'efface ; sur les flancs, elle coule.
  const dehors = p.x < VX0 || p.x > VX1;
  const u = 0.5 + 0.5 * Math.sin(t * 0.9 + p.x * 0.05);
  const sens = dehors ? 2 * borne((p.y - VHAUT + 4) / 12) - 1 : -1;
  return [2 * Math.sin(t * 1.1 + p.y * 0.05), 3 * u * sens, 1, 1 - 0.35 * u];
};
