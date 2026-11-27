/* e5e22324-6420-479b-8b84-a9e99a86eea7 — Quel volcan italien a enseveli Pompéi et Herculanum ? → Le Vésuve. Vu de la baie de Naples : le cône, quatre villes à son pied (Herculanum, Oplontis, Pompéi, Stabies), le panache, puis la cendre qui les recouvre une à une. */
import { aplat, dist, forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "vesuvecendres";

const SOL = 192;
const CONE: [number, number][] = [[44, SOL], [128, 84], [150, 70], [166, 76], [182, 70], [200, 80], [296, SOL]];
const CRATERE = 166;
// De gauche à droite le long de la côte : Herculanum, Oplontis, Pompéi, Stabies.
const VILLES = [70, 140, 214, 288];
// Le panache : un tronc qui monte du cratère, puis s'étale en parasol.
const BOUFFEES: [number, number, number][] = [
  [CRATERE, 62, 6], [CRATERE - 1, 54, 7], [CRATERE + 1, 46, 8], [CRATERE, 38, 10],
  [CRATERE - 18, 28, 14], [CRATERE + 18, 27, 14], [CRATERE, 22, 13], [CRATERE - 40, 28, 13], [CRATERE + 40, 27, 13], [CRATERE - 60, 31, 10], [CRATERE + 60, 30, 10], [CRATERE - 28, 18, 10], [CRATERE + 30, 18, 10],
];
const dansPanache = (x: number, y: number) => BOUFFEES.some(([cx, cy, R]) => dist(x, y, cx, cy) < R);

/** Une ville : trois maisons serrées, toit en pointe. */
function ville(P: Pinceau, x: number) {
  for (const [dx, l, h] of [[-17, 11, 9], [-4, 12, 13], [10, 10, 8]]) {
    const x0 = x + dx, y1 = SOL + 6, y0 = y1 - h;
    P.trace([[x0, y1], [x0, y0], [x0 + l / 2, y0 - 6], [x0 + l, y0], [x0 + l, y1]], { pas: 1.1, r: 0.75, c: "encre", t0: 0, t1: 0.15 });
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : la côte et la baie.
  P.ligne(20, SOL + 7, 340, SOL + 7, { pas: 3, r: 0.6, c: "pale" });
  for (let r = 0; r < 3; r++) for (let x = 24 + r * 7; x < 336; x += 14) P.ligne(x, 210 + r * 9, x + 6, 210 + r * 9, { pas: 1.6, r: 0.55, c: "bleu" });

  // Le cône du Vésuve, plus sombre sur son flanc droit.
  P.etape("souffle");
  aplat(P, CONE, "encre", { d: 1.7, r: (x) => (x > CRATERE ? 0.75 : 0.5), fond: 0.16, t: (_x, y) => (0.35 * (SOL - y)) / (SOL - 70) });

  // Les quatre villes à son pied.
  VILLES.forEach((x, k) => {
    P.etape("goutte");
    ville(P, x);
    if (k === 2) P.texte(x, SOL + 20, "Pompéi", { police: "sans", gras: true, taille: 12, c: "encre" });
  });

  // Le panache monte du cratère.
  P.etape("tonnerre");
  forme(P, dansPanache, [CRATERE - 72, 6, CRATERE + 72, 70], "gris", { d: 1.5, r: 0.65, fond: 0.4, e: 2.2, t: (_x, y) => (0.4 * (70 - y)) / 64 });

  // La cendre retombe et recouvre chaque ville, l'une après l'autre.
  VILLES.forEach((x) => {
    P.etape("tic");
    P.semer((px, py) => ((px - x) / 25) ** 2 + ((py - (SOL + 6)) / 12) ** 2 < 1 && py < SOL + 6, [x - 25, SOL - 6, x + 25, SOL + 6], {
      d: 1.25,
      r: 0.7,
      c: "gris",
      t: (_px, py) => (0.2 * (py - (SOL - 6))) / 12,
    });
  });

  // La réponse : le cratère rougeoie, et son nom.
  P.etape("carillon");
  P.disque(CRATERE, 73, 6, { d: 1, r: 0.7, c: (x, y) => (dist(x, y, CRATERE, 73) > 3.5 ? "rouge" : "orange") });
  P.texte(306, 112, "Vésuve", { police: "titre", taille: 28, c: "rose" });
};

// Le panache se gonfle et dérive ; le cratère palpite.
export const vie: Vie = vies.selon(
  [(p) => p.c === "gris" && p.y < 70, (p, _i, t) => [1.2 * Math.sin(t * 0.6 + p.y * 0.04), -1.5 - 1.5 * Math.sin(t * 0.9 + p.x * 0.03), 1, 1]],
  [(p) => p.c === "rouge" || p.c === "orange", vies.respire(CRATERE, 73, { ampl: 0.18, v: 3 })],
);
