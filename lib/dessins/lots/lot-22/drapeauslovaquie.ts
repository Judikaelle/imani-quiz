/* 774e06dc-1510-4ab8-95f1-01ae5ce98492 — Quel pays correspond à ce drapeau ? → Slovaquie. Deux drapeaux aux mêmes bandes blanc-bleu-rouge, la Russie et la Slovaquie ; l'écu à double croix sur trois monts ne vient se poser, côté hampe, que sur la Slovaquie. */
import { rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "drapeauslovaquie";

// Deux drapeaux 2:3, côte à côte ; trois bandes égales.
const H = 96, W = 1.5 * H, Y0 = 64, Y1 = Y0 + H, B = H / 3;
const RUSSIE = 28, SLOVAQUIE = 198;
// L'écu : la moitié de la hauteur, centré en hauteur, dans la moitié côté hampe.
const EX = SLOVAQUIE + W / 3, EL = 21, EH = H / 2, ET = Y0 + H / 4, EB = ET + EH;
/** Le contour de l'écu : un haut plat, des flancs droits, puis une pointe arrondie. */
const demiLargeur = (y: number) => {
  const u = (y - ET) / EH;
  if (u < 0 || u > 1) return -1;
  return u < 0.55 ? EL : EL * Math.sqrt(Math.max(0, 1 - ((u - 0.55) / 0.45) ** 2));
};
const dansEcu = (x: number, y: number, marge = 0) => Math.abs(x - EX) <= demiLargeur(y) - marge;
// Les trois monts, en bas de l'écu : celui du milieu plus haut.
const dansMonts = (x: number, y: number) => {
  const mont = (cx: number, h: number, l: number) => y >= EB - 3 - h * Math.max(0, 1 - ((x - cx) / l) ** 2);
  return mont(EX, 17, 11) || mont(EX - 13, 11, 10) || mont(EX + 13, 11, 10);
};
// La double croix : un fût, deux traverses, la haute plus courte.
const dansCroix = (x: number, y: number) => {
  const dx = Math.abs(x - EX);
  return (dx <= 2.4 && y >= ET + 5 && y <= EB - 19) || (dx <= 8.5 && Math.abs(y - (ET + 12)) <= 2.4) || (dx <= 12.5 && Math.abs(y - (ET + 22)) <= 2.6);
};

/** Les trois bandes d'un drapeau : blanc (à peine semé), bleu, rouge. */
function bandes(P: Pinceau, x0: number, trou: (x: number, y: number) => boolean) {
  const x1 = x0 + W;
  P.semer((x, y) => !trou(x, y), [x0 + 2, Y0 + 3, x1 - 2, Y0 + B - 3], { d: 5, r: 0.5, c: "pale", proba: () => 0.55, t: (x) => (0.2 * (x - x0)) / W });
  for (const [k, c] of [[1, "bleu"], [2, "rouge"]] as const) {
    const zone = rect(x0, Y0 + k * B, x1, Y0 + (k + 1) * B);
    P.semer((x, y) => !trou(x, y), [x0, Y0 + k * B, x1, Y0 + (k + 1) * B], {
      d: 1.45,
      r: 0.75,
      c,
      proba: (x, y) => {
        const bord = Math.min(x - zone[0][0], zone[1][0] - x, y - zone[0][1], zone[2][1] - y);
        return 0.4 + 0.6 * Math.exp(-bord / 2.6);
      },
      t: (x) => (0.2 * (x - x0)) / W,
    });
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : les deux hampes, et le bord des drapeaux.
  for (const x0 of [RUSSIE, SLOVAQUIE]) {
    P.ligne(x0 - 6, Y0 - 10, x0 - 6, 228, { pas: 1.8, r: 1, c: "gris" });
    P.bille(x0 - 6, Y0 - 13, 3.5, "gris", 0);
    P.trace(rect(x0, Y0, x0 + W, Y1), { ferme: true, pas: 3, r: 0.6, c: "pale" });
  }
  // La Russie : blanc, bleu, rouge.
  P.etape("souffle");
  bandes(P, RUSSIE, () => false);
  P.texte(RUSSIE + W / 2, 196, "Russie", { police: "sans", gras: true, taille: 15, c: "gris" });
  // La Slovaquie : les mêmes bandes, avec la place de l'écu.
  P.etape("souffle");
  bandes(P, SLOVAQUIE, (x, y) => dansEcu(x, y, -2.6));
  // L'écu, côté hampe : rouge, la double croix blanche, les trois monts bleus.
  P.etape("carillon");
  P.semer((x, y) => dansEcu(x, y) && !dansCroix(x, y), [EX - EL, ET, EX + EL, EB], {
    d: 1,
    r: 0.72,
    c: (x, y) => (dansMonts(x, y) ? "bleu" : "rouge"),
    proba: (x, y) => (!dansEcu(x, y, 2) ? 1 : 0.85),
    t: (_x, y) => (0.25 * (y - ET)) / EH,
  });
  P.texte(SLOVAQUIE + W / 2, 196, "Slovaquie", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Les deux drapeaux flottent : immobiles contre la hampe, l'onde grandit vers le bord libre.
export const vie: Vie = (p, _i, t) => {
  const x0 = p.x >= SLOVAQUIE - 1 ? SLOVAQUIE : RUSSIE;
  if (p.x < x0 - 1 || p.y > Y1 + 2) return [0, 0, 1, 1];
  const u = (p.x - x0) / W;
  return [0, 3 * u * Math.sin(t * 2.2 - (p.x - x0) * 0.035 + (x0 === SLOVAQUIE ? 1.3 : 0)), 1, 1];
};
