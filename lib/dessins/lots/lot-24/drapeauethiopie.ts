/* 0c68a844-74be-4940-b028-90a7fd18e101 — Quel pays correspond à ce drapeau ? → Éthiopie. Le drapeau éthiopien (1:2) se pose bande par bande, son disque bleu et son étoile rayonnante, puis ses trois couleurs passent au drapeau du Ghana (2:3), en 1957 : les couleurs panafricaines (information réécrite du lot d'astuces 06). */
import { dansPoly, dist, distBord, rect, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur } from "@/lib/dessins/planche";
export const nom = "drapeauethiopie";

const H = 76, Y0 = 70, Y1 = Y0 + H, B = H / 3;
// L'Éthiopie, en 1:2 ; le Ghana, en 2:3.
const ETH = { x0: 20, x1: 20 + 2 * H };
const GHA = { x0: 228, x1: 228 + 1.5 * H };
const CE: [number, number] = [(ETH.x0 + ETH.x1) / 2, Y0 + H / 2];
const RD = 0.3 * H;
const CG: [number, number] = [(GHA.x0 + GHA.x1) / 2, Y0 + H / 2];
// Les sommets d'une étoile à cinq branches, pointe en haut.
const sommets = (cx: number, cy: number, R: number) =>
  Array.from({ length: 5 }, (_, k): [number, number] => {
    const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  });
const pleine = (cx: number, cy: number, R: number) =>
  Array.from({ length: 10 }, (_, k): [number, number] => {
    const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? R * 0.382 : R;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
const ETOILE_G = pleine(CG[0], CG[1], B * 0.55);

/** Une bande horizontale, semée de gauche à droite (de la hampe au battant). */
function bande(P: Parameters<Dessin>[0], x0: number, x1: number, k: number, c: Couleur) {
  const pts = rect(x0, Y0 + k * B, x1, Y0 + (k + 1) * B);
  const libre = (x: number, y: number) => dansPoly(x, y, pts) && !dansPoly(x, y, ETOILE_G) && distBord(x, y, ETOILE_G) > 1.2;
  P.semer(libre, [x0, Y0 + k * B, x1, Y0 + (k + 1) * B], {
    d: 1.5,
    r: 0.75,
    c,
    proba: (x, y) => 0.45 + 0.55 * Math.exp(-Math.min(distBord(x, y, pts), distBord(x, y, ETOILE_G)) / 2.5),
    t: (x) => (0.25 * (x - x0)) / (x1 - x0),
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : deux hampes sur un même sol.
  for (const x of [ETH.x0 - 4, GHA.x0 - 4]) {
    P.ligne(x, Y0 - 8, x, 214, { pas: 1.8, r: 0.9, c: "gris" });
    P.bille(x, Y0 - 11, 3, "gris", 0);
  }
  P.ligne(10, 216, 350, 216, { pas: 3.4, r: 0.6, c: "pale" });
  // L'Éthiopie : vert en haut, jaune, rouge — le disque laisse sa place.
  const horsDisque = (x: number, y: number) => dist(x, y, CE[0], CE[1]) > RD + 1.2;
  (["vert", "jaune", "rouge"] as const).forEach((c, k) => {
    P.etape("souffle");
    const pts = rect(ETH.x0, Y0 + k * B, ETH.x1, Y0 + (k + 1) * B);
    P.semer((x, y) => dansPoly(x, y, pts) && horsDisque(x, y), [ETH.x0, Y0 + k * B, ETH.x1, Y0 + (k + 1) * B], {
      d: 1.5,
      r: 0.75,
      c,
      proba: (x, y) => 0.45 + 0.55 * Math.exp(-Math.min(x - ETH.x0, ETH.x1 - x, y - (Y0 + k * B), Y0 + (k + 1) * B - y, dist(x, y, CE[0], CE[1]) - RD) / 2.5),
      t: (x) => (0.25 * (x - ETH.x0)) / (ETH.x1 - ETH.x0),
    });
  });
  // Le disque bleu, puis l'étoile tracée et ses cinq rayons.
  P.etape("goutte");
  P.disque(CE[0], CE[1], RD, { d: 1.25, r: 0.75, c: "bleu", proba: (x, y) => 0.72 + 0.28 * Math.exp(-(RD - dist(x, y, CE[0], CE[1])) / 2) });
  P.etape("goutte");
  const S = sommets(CE[0], CE[1], RD * 0.72);
  P.trace([S[0], S[2], S[4], S[1], S[3]], { ferme: true, pas: 1.3, r: 0.8, c: "jaune", t0: 0, t1: 0.3 });
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + Math.PI / 5 + (k * 2 * Math.PI) / 5;
    P.ligne(CE[0] + RD * 0.36 * Math.cos(a), CE[1] + RD * 0.36 * Math.sin(a), CE[0] + RD * 0.86 * Math.cos(a), CE[1] + RD * 0.86 * Math.sin(a), { pas: 1.3, r: 0.7, c: "jaune", t0: 0.3 });
  }
  P.texte((ETH.x0 + ETH.x1) / 2, Y1 + 24, "Éthiopie", { police: "sans", gras: true, taille: 15, c: "encre" });
  // Les couleurs passent au Ghana.
  P.etape("goutte");
  P.ligne(ETH.x1 + 12, CE[1], GHA.x0 - 16, CE[1], { pas: 3, r: 0.9, c: "gris", t0: 0, t1: 0.2 });
  for (const s of [-1, 1]) P.ligne(GHA.x0 - 16, CE[1], GHA.x0 - 22, CE[1] + s * 5, { pas: 1.5, r: 0.9, c: "gris", t0: 0.2 });
  // Le Ghana : rouge, or, vert, et l'étoile noire au centre.
  P.etape("souffle");
  (["rouge", "jaune", "vert"] as const).forEach((c, k) => bande(P, GHA.x0, GHA.x1, k, c));
  P.etape("carillon");
  P.semer((x, y) => dansPoly(x, y, ETOILE_G), [CG[0] - B, CG[1] - B, CG[0] + B, CG[1] + B], { d: 0.9, r: 0.65, c: "encre" });
  P.texte(CG[0], Y1 + 24, "Ghana, 1957", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Les deux drapeaux flottent, immobiles contre leur hampe.
export const vie: Vie = (p, _i, t) => {
  if (p.y > Y1 + 1 || p.y < Y0 - 1) return [0, 0, 1, 1];
  const d = [ETH, GHA].find((f) => p.x >= f.x0 - 1 && p.x <= f.x1 + 1);
  if (!d) return [0, 0, 1, 1];
  const u = (p.x - d.x0) / (d.x1 - d.x0);
  return [0, 2.6 * u * Math.sin(t * 2.2 - (p.x - d.x0) * 0.05), 1, 1];
};
