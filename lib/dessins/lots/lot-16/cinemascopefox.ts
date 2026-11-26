/* 65a65758-2e7e-451c-91df-2fbf73f937b2 — Comment appelle-t-on le procédé de projection en écran large développé par la 20th Century Fox dans les années 1950, et lancé avec « La Tunique » (1953) ? → Le Cinémascope. Devant une salle, l'écran d'avant, à peine plus large que haut, puis l'écran du Cinémascope, de même hauteur et près de deux fois et demie plus large que haut. */
import { rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "cinemascopefox";

// Les deux écrans ont la même hauteur ; seule la largeur change.
const CX = 180, Y0 = 34, H = 92, Y1 = Y0 + H;
const AVANT = 1.37 * H; // l'écran d'avant, à peine plus large que haut
const SCOPE = 2.55 * H; // le Cinémascope de 1953
const xA = [CX - AVANT / 2, CX + AVANT / 2] as const;
const xS = [CX - SCOPE / 2, CX + SCOPE / 2] as const;
// Les têtes du public, en deux rangs.
const TETES: [number, number, number][] = [];
for (let r = 0; r < 2; r++)
  for (let x = 40 + r * 18; x <= 330; x += 36) TETES.push([x, 184 + r * 26, 8.5 + r * 1.5]);

export const dessin: Dessin = (P) => {
  // Le décor : la salle, de dos.
  for (const [x, y, R] of TETES) {
    P.semer((px, py) => (px - x) ** 2 + ((py - y) / 1.15) ** 2 <= R * R && py <= y + 3, [x - R, y - R * 1.2, x + R, y + 3], { d: 1.6, r: 0.6, c: "pale" });
    P.semer((px, py) => Math.abs(px - x) <= R * 1.5 && py > y + 4 && py <= y + 14 - Math.abs(px - x) * 0.2, [x - R * 1.5, y + 4, x + R * 1.5, y + 14], { d: 1.9, r: 0.6, c: "pale" });
  }

  // L'écran d'avant.
  P.etape("goutte");
  P.trace(rect(xA[0], Y0, xA[1], Y1), { ferme: true, pas: 1.6, r: 0.8, c: "gris", t0: 0, t1: 0.2 });
  P.semer(() => true, [xA[0] + 2, Y0 + 2, xA[1] - 2, Y1 - 2], { d: 5, r: 0.55, c: "gris", proba: () => 0.5 });

  // Il s'élargit, des deux côtés, sans grandir en hauteur.
  P.etape("souffle");
  for (const s of [-1, 1]) {
    const [bord, loin] = s < 0 ? [xA[0], xS[0]] : [xA[1], xS[1]];
    const [a, b] = [Math.min(bord, loin), Math.max(bord, loin)];
    P.semer(() => true, [a + 2, Y0 + 2, b - 2, Y1 - 2], { d: 5, r: 0.55, c: "encre", proba: () => 0.5, t: (x) => (0.3 * Math.abs(x - bord)) / (b - a) });
    // La flèche qui pousse le bord.
    const y = (Y0 + Y1) / 2, x0 = bord + s * 12, x1 = loin - s * 12;
    P.ligne(x0, y, x1, y, { pas: 2, r: 0.85, c: "encre", t0: 0, t1: 0.3 });
    P.ligne(x1, y, x1 - s * 7, y - 6, { pas: 1.6, r: 0.85, c: "encre", t0: 0.3 });
    P.ligne(x1, y, x1 - s * 7, y + 6, { pas: 1.6, r: 0.85, c: "encre", t0: 0.3 });
  }

  // La réponse : le cadre de l'écran large, et son nom.
  P.etape("carillon");
  P.trace(rect(xS[0] - 3, Y0 - 3, xS[1] + 3, Y1 + 3), { ferme: true, pas: 1.5, r: 0.9, c: "rose", t0: 0, t1: 0.3 });
  P.texte(CX, Y1 + 20, "Cinémascope", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Le public tourne la tête, d'un bord de l'image à l'autre ; une lumière balaie l'écran large.
export const vie: Vie = vies.selon(
  [(p) => p.c === "pale", (_p, _i, t) => [2 * Math.sin(t * 0.7), 0, 1, 1]],
  [(p) => p.c === "encre" && Math.abs(p.y - (Y0 + Y1) / 2) < 8, (p, _i, t) => [Math.sign(p.x - CX) * 2 * (0.5 + 0.5 * Math.sin(t * 2)), 0, 1, 1]],
);
