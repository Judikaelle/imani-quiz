/* 920082d2-498e-4642-9509-36c4d181eb8c — Quel village du nord-est de l'Inde, dans l'État du Meghalaya, est réputé recevoir les précipitations annuelles moyennes les plus abondantes de la planète, avec environ 11 872 mm de pluie par an ? → Mawsynram. La pluie d'une année monte presque au toit d'un immeuble de quatre niveaux : celle de Cherrapunji, en bleu, s'arrête un peu sous celle de Mawsynram, en rose, qui atteint 11 872 mm. */
import { rect, forme, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "pluiemawsynram";

// L'échelle : 14 unités par mètre ; le sol à 212, quatre niveaux de 3 m font le toit à 44.
const SOL = 212, M = 14;
const TOIT = SOL - 12 * M;
const IMM = { x0: 30, x1: 110 };
// Les deux pluviomètres : Cherrapunji juste sous Mawsynram (11,872 m).
const TUBES: { x: number; haut: number; c: Couleur }[] = [
  { x: 165, haut: SOL - 11.872 * M + 4, c: "bleu" },
  { x: 222, haut: SOL - 11.872 * M, c: "rose" },
];
const DEMI = 15;
// Les gouttes qui tombent dans chaque tube : x, y de départ, phase.
const GOUTTES = TUBES.map(({ x }, k) => [-8, 0, 8].map((dx, j): [number, number, number] => [x + dx, 18 + ((j * 7 + k * 5) % 12), (j * 0.37 + k * 0.21) % 1]));

function tube(P: Pinceau, x: number, haut: number, c: Couleur) {
  // Le verre, puis l'eau qui monte depuis le fond.
  P.ligne(x - DEMI - 2, SOL, x - DEMI - 2, TOIT - 6, { pas: 2.2, r: 0.7, c: "gris", t0: 0, t1: 0.1 });
  P.ligne(x + DEMI + 2, SOL, x + DEMI + 2, TOIT - 6, { pas: 2.2, r: 0.7, c: "gris", t0: 0, t1: 0.1 });
  forme(P, (px, py) => Math.abs(px - x) <= DEMI && py >= haut && py <= SOL, [x - DEMI, haut, x + DEMI, SOL], c, {
    d: 1.5,
    r: 0.75,
    fond: 0.3,
    t: (_px, py) => (0.35 * (SOL - py)) / (SOL - haut),
  });
  for (const [gx, gy] of GOUTTES[TUBES.findIndex((tb) => tb.x === x)]) P.ligne(gx, gy, gx, gy + 5, { pas: 1.6, r: 0.75, c, t0: 0.35, t1: 0.4 });
}

export const dessin: Dessin = (P) => {
  // Le décor : le sol, et la hauteur du toit reportée jusqu'aux tubes.
  P.ligne(18, SOL + 1, 342, SOL + 1, { pas: 3.4, r: 0.6, c: "pale" });
  P.ligne(IMM.x1 + 4, TOIT, 240, TOIT, { pas: 4, r: 0.5, c: "pale" });
  // L'immeuble : quatre niveaux de 3 m, deux fenêtres chacun.
  P.etape("souffle");
  P.trace(rect(IMM.x0, TOIT, IMM.x1, SOL), { ferme: true, pas: 1.6, r: 0.85, c: "encre", t0: 0, t1: 0.25 });
  for (let n = 0; n < 4; n++) {
    const y = SOL - (n + 1) * 3 * M;
    if (n < 3) P.ligne(IMM.x0, y, IMM.x1, y, { pas: 3, r: 0.55, c: "gris" });
    for (const fx of n === 0 ? [44] : [44, 80]) P.trace(rect(fx, y + 10, fx + 16, y + 28), { ferme: true, pas: 1.5, r: 0.6, c: "encre", t0: 0.1 + n * 0.05, t1: 0.15 + n * 0.05 });
  }
  P.trace(rect(78, SOL - 26, 96, SOL), { ferme: false, pas: 1.5, r: 0.6, c: "encre", t0: 0.1, t1: 0.15 });
  // Cherrapunji, en bleu.
  P.etape("souffle");
  tube(P, TUBES[0].x, TUBES[0].haut, "bleu");
  P.texte(TUBES[0].x, 227, "Cherrapunji", { police: "sans", gras: true, taille: 13, c: "bleu" });
  // Mawsynram, un peu plus haut : la réponse.
  P.etape("carillon");
  tube(P, TUBES[1].x, TUBES[1].haut, "rose");
  P.texte(TUBES[1].x + DEMI + 9, TOIT + 12, "11 872 mm", { aligne: "left", police: "sans", gras: true, taille: 16, c: "rose" });
};

// Il pleut : les gouttes tombent dans les tubes et s'y fondent ; la surface de l'eau ondule.
export const vie: Vie = (p, _i, t) => {
  if (p.e < 2) return [0, 0, 1, 1];
  const k = p.e - 2;
  if (p.y < TOIT - 8) {
    const g = GOUTTES[k].find(([gx, gy]) => Math.abs(p.x - gx) < 1 && p.y >= gy - 0.5 && p.y <= gy + 5.5);
    if (!g) return [0, 0, 1, 1];
    const u = (t * 0.9 + g[2]) % 1;
    return [0, 18 * u, 1, 1 - u];
  }
  const prof = p.y - TUBES[k].haut;
  if (prof < 0 || Math.abs(p.x - TUBES[k].x) > DEMI) return [0, 0, 1, 1];
  return [0, 1.3 * Math.exp(-prof / 6) * Math.sin(t * 2.6 + p.x * 0.11), 1, 1];
};
