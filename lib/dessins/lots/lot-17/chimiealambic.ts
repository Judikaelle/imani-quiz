/* a0bc206c-d7a7-4109-9afa-a4375351ece0 — Quelle technique permet de séparer les constituants d'un mélange liquide selon leur température d'ébullition ? → La distillation. Un alambic : le vin chauffe sur le feu, sa vapeur monte dans le col, se refroidit dans le serpentin plongé dans l'eau, et l'alcool tombe goutte à goutte dans un verre. */
import { dist, forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimiealambic";

const SOL = 226;
// La cucurbite (la panse), son col et son chapiteau.
const PX = 100, PY = 150, PRX = 52, PRY = 40;
const PANSE = (x: number, y: number) => ((x - PX) / PRX) ** 2 + ((y - PY) / PRY) ** 2 <= 1;
const COL = (x: number, y: number) => Math.abs(x - PX) <= 12 && y >= 76 && y <= 114;
const CHAPITEAU = (x: number, y: number) => y <= 80 && ((x - PX) / 28) ** 2 + ((y - 80) / 22) ** 2 <= 1;
const ALAMBIC = (x: number, y: number) => PANSE(x, y) || COL(x, y) || CHAPITEAU(x, y);
// Le tuyau qui descend du chapiteau au bassin.
const TUYAU: [number, number][] = [[124, 68], [166, 64], [212, 86]];
// Le bassin d'eau froide, et le serpentin qui y descend.
const BX0 = 206, BX1 = 282, BY0 = 72, BY1 = 212;
const SERPENTIN: [number, number][] = [[212, 86], [268, 98], [220, 116], [268, 134], [220, 152], [268, 170], [282, 180], [318, 180], [318, 188]];
// Le verre, sous le robinet.
const VX0 = 301, VX1 = 335, VY0 = 202;
const GOUTTES: [number, number][] = [[318, 193], [318, 199]];

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(16, SOL, 344, SOL, { pas: 3.4, r: 0.6, c: "pale" });
  // L'alambic : panse, chapiteau, tuyau, bassin et serpentin, le verre vide.
  P.etape("souffle");
  forme(P, ALAMBIC, [PX - PRX - 1, 56, PX + PRX + 1, PY + PRY + 1], "encre", { d: 1.4, r: 0.75, fond: 0 });
  for (const s of [-2.2, 2.2]) P.trace(TUYAU.map(([x, y]): [number, number] => [x, y + s]), { pas: 1.5, r: 0.7, c: "encre", t0: 0.1, t1: 0.3 });
  P.trace([[BX0, BY0], [BX0, BY1], [BX1, BY1], [BX1, BY0]], { pas: 1.6, r: 0.8, c: "encre", t0: 0.15, t1: 0.35 });
  P.semer((x, y) => y > BY0 + 8, [BX0 + 2, BY0, BX1 - 2, BY1 - 2], { d: 2.6, r: 0.6, c: "bleu", proba: (_x, y) => (y < BY0 + 11 ? 1 : 0.35), t0: 0.2, t1: 0.4 });
  P.trace(SERPENTIN, { pas: 1.5, r: 0.85, c: "encre", t0: 0.25, t1: 0.45 });
  P.trace([[VX0, VY0], [VX0 + 2, SOL - 1], [VX1 - 2, SOL - 1], [VX1, VY0]], { pas: 1.4, r: 0.75, c: "encre", t0: 0.3, t1: 0.4 });
  // Le vin, au fond de la panse.
  P.etape("goutte");
  P.semer((x, y) => PANSE(x, y) && y > PY - 4, [PX - PRX, PY - 4, PX + PRX, PY + PRY], {
    d: 1.4,
    r: 0.75,
    c: (_x, y) => (y < PY - 1 ? "violet" : P.rng() < 0.3 ? "rouge" : "violet"),
    proba: (_x, y) => (y < PY - 1 ? 1 : 0.55),
    t: (_x, y) => (0.25 * (PY + PRY - y)) / (PRY + 4),
  });
  P.texte(PX - PRX - 6, PY + 14, "vin", { aligne: "right", police: "sans", gras: true, taille: 15, c: "violet" });
  // Le feu.
  P.etape("souffle");
  P.semer(
    (x, y) => {
      const s = (SOL - 2 - y) / 34;
      if (s < 0 || s > 1) return false;
      const w = 30 * (1 - s) ** 0.9 * Math.min(1, 0.45 + 3 * s);
      return Math.abs(x - PX) <= w * (0.75 + 0.25 * Math.cos((x - PX) * 0.45));
    },
    [PX - 32, SOL - 37, PX + 32, SOL - 1],
    { d: 1.3, r: 0.75, c: (x, y) => (dist(x, y, PX, SOL - 8) < 9 ? "jaune" : "orange"), t: (_x, y) => (0.3 * (SOL - y)) / 30 },
  );
  // La vapeur monte dans le chapiteau, puis file dans le tuyau.
  P.etape("souffle");
  P.semer((x, y) => PANSE(x, y) && y < PY - 8 && y > PY - PRY + 4, [PX - PRX, PY - PRY, PX + PRX, PY], { d: 3.6, r: 0.8, c: "gris", t0: 0, t1: 0.1 });
  P.semer((x, y) => (COL(x, y) && Math.abs(x - PX) < 7) || (CHAPITEAU(x, y) && y > 62), [PX - 28, 56, PX + 28, 114], { d: 3, r: 0.8, c: "gris", t: (_x, y) => (0.15 * (114 - y)) / 58 + 0.1 });
  P.trace(TUYAU, { pas: 2.6, r: 0.8, c: "gris", t0: 0.25, t1: 0.4 });
  // L'alcool, goutte à goutte, au fond du verre.
  P.etape("carillon");
  GOUTTES.forEach(([x, y], k) => P.disque(x, y, 2, { d: 0.7, r: 0.65, c: "rose", t0: 0.05 * k, t1: 0.05 * k + 0.02 }));
  P.semer((x, y) => y > 210 && x > VX0 + 2 + ((y - VY0) / 24) * 2 && x < VX1 - 2 - ((y - VY0) / 24) * 2, [VX0, 210, VX1, SOL - 2], { d: 1.2, r: 0.7, c: "rose", t0: 0.15, t1: 0.3 });
  P.texte(318, 150, "alcool", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Le feu danse, la vapeur file vers le bassin, et l'alcool tombe goutte à goutte.
export const vie: Vie = vies.selon(
  [(p) => p.e === 3, (p, _i, t) => [0.8 * Math.sin(t * 6.5 + p.y * 0.18), -1.3 * Math.abs(Math.sin(t * 4.3 + p.x * 0.05)) * ((SOL - p.y) / 34), 1, 1]],
  [(p) => p.e === 4, vies.vague({ v: 70, long: 220, ampl: 0.9, large: 120 })],
  [(p) => p.e === 5 && p.y < VY0, (_p, _i, t) => { const u = (t * 0.9) % 1; return [0, 12 * u * u, 1, u < 0.85 ? 1 : (1 - u) / 0.15]; }],
);
