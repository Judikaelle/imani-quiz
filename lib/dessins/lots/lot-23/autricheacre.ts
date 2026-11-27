/* f4d71f22-3ab0-4d87-b361-2e00df52e56e — Quel pays correspond à ce drapeau ? → Autriche. La tunique du duc, rougie en haut et en bas, restée blanche sous la ceinture (la légende du siège d'Acre, 1191, de l'information réécrite du lot 03) ; puis le drapeau rouge-blanc-rouge, à ses proportions 2:3, se pose à côté. */
import { dansPoly, distBord, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "autricheacre";

// La tunique, à plat : encolure, épaules, manches courtes, puis le corps jusqu'à l'ourlet.
const TUNIQUE: [number, number][] = [
  [82, 34], [96, 46], [110, 34], [140, 42], [160, 74], [146, 82], [134, 66], [138, 196], [54, 196], [58, 66], [46, 82], [32, 74], [52, 42],
];
// La ceinture couvrait cette bande : elle est restée blanche.
const CEINTURE_HAUT = 94, CEINTURE_BAS = 140;

// Le drapeau : 2:3, trois bandes égales.
const X0 = 192, Y0 = 62, H = 96, W = 1.5 * H, X1 = X0 + W, Y1 = Y0 + H;
const BANDES = [rect(X0, Y0, X1, Y0 + H / 3), rect(X0, Y0 + H / 3, X1, Y0 + (2 * H) / 3), rect(X0, Y0 + (2 * H) / 3, X1, Y1)];

export const dessin: Dessin = (P) => {
  // Le décor : la hampe du drapeau à venir.
  P.ligne(X0 - 6, Y0 - 10, X0 - 6, 220, { pas: 1.8, r: 0.9, c: "gris" });
  P.bille(X0 - 6, Y0 - 13, 3.5, "gris", 0);
  // La tunique du duc.
  P.etape("goutte");
  P.trace(TUNIQUE, { ferme: true, pas: 1.6, r: 0.75, c: "encre", t0: 0, t1: 0.3 });
  // Le sang du combat : tout rougit, sauf sous la ceinture.
  P.etape("souffle");
  P.semer((x, y) => dansPoly(x, y, TUNIQUE) && distBord(x, y, TUNIQUE) > 1.2 && (y < CEINTURE_HAUT || y > CEINTURE_BAS), [30, 34, 162, 196], {
    d: 1.5,
    r: 0.72,
    c: "rouge",
    proba: (x, y) => 0.4 + 0.6 * Math.exp(-Math.min(distBord(x, y, TUNIQUE), Math.abs(y - CEINTURE_HAUT), Math.abs(y - CEINTURE_BAS)) / 3),
    t: (_x, y) => (0.3 * Math.min(Math.abs(y - CEINTURE_HAUT), Math.abs(y - CEINTURE_BAS))) / 60,
  });
  // La bande blanche, là où était la ceinture.
  P.etape("goutte");
  for (const y of [CEINTURE_HAUT, CEINTURE_BAS]) P.ligne(57, y, 136, y, { pas: 2.4, r: 0.5, c: "gris" });
  P.semer((x, y) => dansPoly(x, y, TUNIQUE) && y > CEINTURE_HAUT + 2 && y < CEINTURE_BAS - 2, [56, CEINTURE_HAUT, 138, CEINTURE_BAS], { d: 5, r: 0.5, c: "pale", proba: () => 0.6 });
  P.texte(96, 216, "1191", { police: "titre", taille: 22, c: "gris" });
  // Le drapeau : rouge, blanc, rouge.
  P.etape("carillon");
  P.trace(rect(X0, Y0, X1, Y1), { ferme: true, pas: 3, r: 0.55, c: "pale" });
  for (const k of [0, 2])
    P.semer((x, y) => dansPoly(x, y, BANDES[k]), [X0, BANDES[k][0][1], X1, BANDES[k][2][1]], {
      d: 1.4,
      r: 0.75,
      c: "rouge",
      proba: (x, y) => 0.42 + 0.58 * Math.exp(-distBord(x, y, BANDES[k]) / 3),
      t: (x) => (0.25 * (x - X0)) / W,
    });
  P.semer((x, y) => dansPoly(x, y, BANDES[1]), [X0, Y0 + H / 3, X1, Y0 + (2 * H) / 3], { d: 5, r: 0.5, c: "pale", proba: () => 0.6 });
};

// La tunique pend de son encolure et se balance un peu ; le drapeau flotte, immobile contre la hampe.
export const vie: Vie = (p, _i, t) => {
  if (p.x < X0 - 12 && p.e >= 1) {
    const a = 0.025 * Math.sin(t * 1.3);
    const dx = p.x - 96, dy = p.y - 40;
    return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
  }
  if (p.e === 4) {
    const u = (p.x - X0) / W;
    return [0, 3 * u * Math.sin(t * 2.2 - (p.x - X0) * 0.035), 1, 1];
  }
  return [0, 0, 1, 1];
};
