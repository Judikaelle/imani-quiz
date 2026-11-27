/* 222a2249-ccdf-47d7-a4ce-0a2211d8d43a — Quelle loi physique énonce que dans un circuit électrique, l'intensité du courant est proportionnelle à la tension appliquée et inversement proportionnelle à la résistance ? → La loi d'Ohm. Un circuit fermé : la pile donne la tension U, la résistance R freine, le courant I fait le tour, et la loi s'écrit au milieu : U = R × I. */
import { rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "ohmcircuit";

// Le circuit : un rectangle, la pile sur le côté gauche, la résistance en haut.
const G = 70, D = 290, H = 54, B = 194;
const YP = 116; // la plaque longue (+) de la pile ; la courte (−) dessous
const RX0 = 146, RX1 = 214; // la résistance, sur le fil du haut

/** Où en est un point du tour, dans le sens du courant : du − de la pile, on monte, on va à droite, on descend, on revient. */
const tour = (x: number, y: number) => {
  const d = [Math.abs(x - G), Math.abs(y - H), Math.abs(x - D), Math.abs(y - B)];
  const k = d.indexOf(Math.min(...d));
  if (k === 0) return B - y;
  if (k === 1) return B - H + (x - G);
  if (k === 2) return B - H + (D - G) + (y - H);
  return 2 * (B - H) + (D - G) + (D - x);
};
const PERIMETRE = 2 * (B - H) + 2 * (D - G);

export const dessin: Dessin = (P) => {
  // Les fils, d'un trait.
  P.etape("souffle");
  P.ligne(G, YP - 4, G, H, { pas: 2.2, r: 0.85, c: "encre", t1: 0.15 });
  P.ligne(G, H, RX0, H, { pas: 2.2, r: 0.85, c: "encre", t0: 0.15, t1: 0.3 });
  P.ligne(RX1, H, D, H, { pas: 2.2, r: 0.85, c: "encre", t0: 0.3, t1: 0.4 });
  P.ligne(D, H, D, B, { pas: 2.2, r: 0.85, c: "encre", t0: 0.4, t1: 0.55 });
  P.ligne(D, B, G, B, { pas: 2.2, r: 0.85, c: "encre", t0: 0.55, t1: 0.75 });
  P.ligne(G, B, G, YP + 14, { pas: 2.2, r: 0.85, c: "encre", t0: 0.75, t1: 0.85 });
  // La pile : la tension U.
  P.etape("goutte");
  P.ligne(G - 18, YP, G + 18, YP, { pas: 1.1, r: 1, c: "encre" });
  for (const dy of [-1, 1]) P.ligne(G - 9, YP + 12 + dy, G + 9, YP + 12 + dy, { pas: 1.1, r: 1, c: "encre" });
  P.texte(G - 32, YP + 7, "U", { police: "titre", taille: 22, c: "encre" });
  // La résistance : R, qui freine.
  P.etape("goutte");
  P.semer(() => true, [RX0, H - 9, RX1, H + 9], { d: 1.4, r: 0.7, c: "orange" });
  P.trace(rect(RX0, H - 9, RX1, H + 9), { ferme: true, pas: 1.3, r: 0.85, c: "encre" });
  P.texte((RX0 + RX1) / 2, H - 26, "R", { police: "titre", taille: 22, c: "encre" });
  // Le courant I fait le tour : des grains, et des flèches dans son sens.
  P.etape("tic");
  for (let s = 6; s < PERIMETRE; s += 9) {
    let x: number, y: number;
    if (s < B - H) [x, y] = [G, B - s];
    else if (s < B - H + D - G) [x, y] = [G + s - (B - H), H];
    else if (s < 2 * (B - H) + D - G) [x, y] = [D, H + s - (B - H) - (D - G)];
    else [x, y] = [D - (s - 2 * (B - H) - (D - G)), B];
    const dansPile = x === G && y > YP - 6 && y < YP + 16;
    const dansR = y === H && x > RX0 - 2 && x < RX1 + 2;
    if (!dansPile && !dansR) P.point(x + (x === G ? 5 : x === D ? -5 : 0), y + (y === H ? 5 : y === B ? -5 : 0), 1.15, "bleu", (0.3 * s) / PERIMETRE);
  }
  // Les flèches : vers le haut à gauche, à droite en haut, vers le bas à droite, à gauche en bas.
  const fleche = (x: number, y: number, ux: number, uy: number) => {
    for (const s of [-1, 1]) P.ligne(x, y, x - 7 * ux + 6 * s * uy, y - 7 * uy + 6 * s * ux, { pas: 1.2, r: 0.9, c: "bleu" });
  };
  fleche(G + 5, 160, 0, -1);
  fleche(108, H + 5, 1, 0);
  fleche(252, H + 5, 1, 0);
  fleche(D - 5, 124, 0, 1);
  fleche(180, B - 5, -1, 0);
  P.texte(D + 20, 128, "I", { police: "titre", taille: 22, c: "bleu" });
  // La loi.
  P.etape("carillon");
  P.semer(() => true, [118, 108, 242, 140], { d: 2.2, r: 0.6, c: "rose", proba: (x, y) => (x < 122 || x > 238 || y < 112 || y > 136 ? 1 : 0) });
  P.texte(180, 125, "U = R × I", { police: "titre", taille: 26, c: "rose" });
};

// Le courant circule : une onde fait le tour du circuit, dans son sens ; le reste ne bouge pas.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "bleu") return [0, 0, 1, 1];
  let u = (tour(p.x, p.y) - t * 90) % PERIMETRE;
  if (u < 0) u += PERIMETRE;
  const d = Math.min(u, PERIMETRE - u);
  return [0, 0, 1 + 0.8 * Math.exp(-(d * d) / 300), 1];
};
