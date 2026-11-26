/* 528837d9-5efd-41fc-8557-96af767e228e — Larges d'environ 1 700 mètres, quelles chutes d'eau sont souvent qualifiées de plus grand rideau d'eau tombant d'un seul tenant au monde ? → Chutes Victoria. Le Zambèze arrive, la « fumée qui gronde » monte, puis le rideau tombe d'un seul tenant, à l'échelle : 1 700 m de large pour 108 m de haut. */
import { forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chutesvictoria";

// Le rideau, à l'échelle : 1 700 m de large, 108 m de haut au plus.
const XG = 32, LARGE = 262;
const XD = XG + LARGE;
const HAUT = (LARGE * 108) / 1700;
const LEVRE = 146, PIED = LEVRE + HAUT;
// La « fumée qui gronde » : des volutes qui montent au-dessus du rideau.
const VOLUTES: [number, number, number][] = [
  [52, LEVRE - 22, 14], [78, LEVRE - 26, 16], [74, LEVRE - 50, 13], [110, LEVRE - 24, 15], [106, LEVRE - 54, 16], [118, LEVRE - 84, 13],
  [146, LEVRE - 26, 15], [176, LEVRE - 24, 16], [168, LEVRE - 52, 15], [208, LEVRE - 28, 15], [214, LEVRE - 58, 13],
  [242, LEVRE - 24, 16], [250, LEVRE - 50, 15], [256, LEVRE - 76, 11], [276, LEVRE - 26, 13],
];
const dansFumee = (x: number, y: number) => y < LEVRE - 8 && VOLUTES.some(([cx, cy, R]) => (x - cx) ** 2 + (y - cy) ** 2 < (1.4 * R) ** 2);

export const dessin: Dessin = (P) => {
  // Le décor : les deux rives de roche, et le bord des gorges.
  for (const [x0, x1] of [[XG - 14, XG], [XD, XD + 10]])
    P.semer((x, y) => y > LEVRE - 1 + 3 * Math.sin(x), [x0, LEVRE - 4, x1, PIED + 14], { d: 1.6, r: 0.65, c: "gris", proba: (x) => 0.25 + 0.75 * Math.exp(-Math.min(Math.abs(x - XG), Math.abs(x - XD)) / 2) });
  P.ligne(XG - 14, PIED + 14, XD + 10, PIED + 14, { pas: 3.4, r: 0.6, c: "pale" });

  // Le Zambèze arrive, en nappe, jusqu'à la lèvre.
  P.etape("souffle");
  for (let k = 0; k < 3; k++) {
    const y = LEVRE - 2.5 - k * 2.6;
    for (let x = XG + k * 2; x <= XD - k * 2; x += 3.4 + k) P.ligne(x, y, x + 2.2, y, { pas: 1.1, r: 0.7 - k * 0.08, c: "bleu", t0: (0.3 * (x - XG)) / LARGE });
  }

  // La fumée qui gronde : les embruns montent bien plus haut que la chute.
  P.etape("tonnerre");
  forme(P, dansFumee, [XG - 20, 20, XD + 20, LEVRE - 8], "gris", { d: 1.9, r: 0.6, fond: 0.12, e: 2, t: (_x, y) => (0.45 * (LEVRE - y)) / 110 });

  // La réponse : le rideau tombe d'un seul tenant, de bout en bout.
  P.etape("carillon");
  // Des filets serrés, tous jointifs : la densité varie, jamais de trou.
  for (let x = XG; x <= XD; x += 1.5) {
    const dense = 0.5 + 0.5 * Math.abs(Math.sin(x * 0.7 + 2 * Math.sin(x * 0.13)));
    P.ligne(x, LEVRE, x + 0.4, PIED, { pas: 1.5, r: 0.45 + 0.4 * dense, c: "bleu", t0: (0.3 * (x - XG)) / LARGE });
  }
  P.ligne(XG, LEVRE, XD, LEVRE, { pas: 1, r: 0.9, c: "bleu", t0: 0, t1: 0.3 });
  // L'écume au pied.
  for (let x = XG; x <= XD; x += 1.8) P.point(x, PIED + 2 + 2 * P.rng(), 0.7, "gris", (0.3 * (x - XG)) / LARGE + 0.05);
  // La largeur, et la hauteur.
  P.ligne(XG, PIED + 24, XD, PIED + 24, { pas: 2, r: 0.7, c: "rose", t0: 0.1, t1: 0.3 });
  for (const x of [XG, XD]) P.ligne(x, PIED + 19, x, PIED + 29, { pas: 1.6, r: 0.7, c: "rose" });
  P.texte((XG + XD) / 2, PIED + 42, "1 700 m", { police: "sans", gras: true, taille: 18, c: "rose" });
  P.ligne(XD + 15, LEVRE, XD + 15, PIED, { pas: 1.6, r: 0.6, c: "encre", t0: 0.2, t1: 0.3 });
  P.texte(XD + 19, (LEVRE + PIED) / 2, "108 m", { police: "sans", gras: true, taille: 12, aligne: "left", c: "encre" });
};

// L'eau tombe sans arrêt ; les embruns montent et retombent.
export const vie: Vie = vies.selon(
  [(p) => p.c === "bleu" && p.y >= LEVRE, (p, _i, t) => [0, 0.9 * Math.sin(t * 5 - p.y * 0.35 + p.x * 0.02), 1, 1]],
  [(p) => p.e === 2, (p, _i, t) => [0.8 * Math.sin(t * 0.7 + p.y * 0.02), -1.6 - 1.6 * Math.sin(t * 0.9 + p.x * 0.02), 1, 1]],
);
