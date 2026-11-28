/* 9e732702-3e3f-4cb2-b153-8536a36678a1 — Combien de bandes de couleur compte la version la plus courante du drapeau arc-en-ciel des fiertés ? → Six. Le drapeau de 1978 se pose en huit bandes, le rose vif puis le turquoise sont barrés, et le drapeau d'aujourd'hui se pose en six : rouge, orange, jaune, vert, bleu, violet. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "arcencielsixbandes";

const Y0 = 40, H = 128, Y1 = Y0 + H;
// Le drapeau de 1978, puis celui d'aujourd'hui : même hauteur, deux bandes de moins.
const AVANT = { x0: 34, x1: 154 };
const APRES = { x0: 206, x1: 326 };
// De haut en bas : rose vif, rouge, orange, jaune, vert, turquoise, indigo, violet.
const HUIT: Couleur[] = ["rose", "rouge", "orange", "jaune", "vert", "bleu", "indigo", "violet"];
// Rouge, orange, jaune, vert, bleu, violet.
const SIX: Couleur[] = ["rouge", "orange", "jaune", "vert", "indigo", "violet"];

/** Une bande, semée de la hampe au battant, serrée à ses bords. */
function bande(P: Pinceau, x0: number, x1: number, y0: number, y1: number, c: Couleur) {
  P.semer(() => true, [x0, y0, x1, y1], {
    d: 1.45,
    r: 0.72,
    c,
    proba: (x, y) => 0.42 + 0.58 * Math.exp(-Math.min(x - x0, x1 - x, y - y0, y1 - y) / 2.2),
    t: (x) => (0.22 * (x - x0)) / (x1 - x0),
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : deux hampes sur un même sol.
  for (const { x0 } of [AVANT, APRES]) {
    P.ligne(x0 - 4, Y0 - 8, x0 - 4, 214, { pas: 1.8, r: 0.9, c: "gris" });
    P.bille(x0 - 4, Y0 - 11, 3, "gris", 0);
  }
  P.ligne(12, 216, 348, 216, { pas: 3.4, r: 0.6, c: "pale" });
  // 1978 : huit bandes, une à une.
  const b8 = H / 8;
  HUIT.forEach((c, k) => {
    P.etape("tic");
    bande(P, AVANT.x0, AVANT.x1, Y0 + k * b8, Y0 + (k + 1) * b8, c);
    if (k === 7) P.texte((AVANT.x0 + AVANT.x1) / 2, Y1 + 20, "1978", { police: "sans", gras: true, taille: 16, c: "gris" });
  });
  // Le rose vif disparaît, puis le turquoise.
  for (const k of [0, 5]) {
    P.etape("faux");
    const y = Y0 + (k + 0.5) * b8;
    P.ligne(AVANT.x0 - 2, y, AVANT.x1 + 6, y, { pas: 1.6, r: 1.05, c: "encre", t0: 0, t1: 0.2 });
  }
  // Aujourd'hui : six bandes, la dernière en carillon.
  const b6 = H / 6;
  SIX.forEach((c, k) => {
    P.etape(k === 5 ? "carillon" : "tic");
    bande(P, APRES.x0, APRES.x1, Y0 + k * b6, Y0 + (k + 1) * b6, c);
    if (k === 5) P.texte((APRES.x0 + APRES.x1) / 2, Y1 + 24, "6", { police: "titre", taille: 34, c: "rose" });
  });
};

// Les deux drapeaux flottent, immobiles contre leur hampe ; les traits suivent leur bande.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 0 || p.y < Y0 - 1 || p.y > Y1 + 1) return [0, 0, 1, 1];
  const d = p.x < 180 ? AVANT : APRES;
  const u = Math.max(0, Math.min(1, (p.x - d.x0) / (d.x1 - d.x0)));
  return [0, 2.6 * u * Math.sin(t * 2.2 - (p.x - d.x0) * 0.05), 1, 1];
};
