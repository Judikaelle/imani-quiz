/* 14649f3c-894c-48e0-85ca-4cc0b8dc4366 — Quelle cagnotte record la 10e édition de The International (Dota 2), le tournoi organisé par Valve, a-t-elle offerte en 2021 ? → 40 millions de dollars. Quarante billets comptés un à un, quatre rangées de dix : un million chacun, 40 millions en tout. */
import { rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "esportti10";

const COLS = 10, RANGS = 4;
const W = 27, H = 15, PAS_X = 31, PAS_Y = 23;
const X0 = 180 - ((COLS - 1) * PAS_X) / 2, Y0 = 70;
const BILLETS: [number, number][] = Array.from({ length: COLS * RANGS }, (_, k): [number, number] => [X0 + (k % COLS) * PAS_X, Y0 + Math.floor(k / COLS) * PAS_Y]);

/** Un billet : son cadre, un liseré, et le médaillon au milieu. */
function billet(P: Pinceau, x: number, y: number, c: Couleur) {
  P.trace(rect(x - W / 2, y - H / 2, x + W / 2, y + H / 2), { ferme: true, pas: 1.5, r: 0.7, c, t0: 0, t1: 0.06 });
  P.trace(rect(x - W / 2 + 2.5, y - H / 2 + 2.5, x + W / 2 - 2.5, y + H / 2 - 2.5), { ferme: true, pas: 2.6, r: 0.4, c, t0: 0.02, t1: 0.08 });
  P.semer((px, py) => ((px - x) / 4.2) ** 2 + ((py - y) / 3.8) ** 2 <= 1, [x - 5, y - 4, x + 5, y + 4], { d: 1, r: 0.55, c, t0: 0.04, t1: 0.08 });
}

export const dessin: Dessin = (P) => {
  // Le décor : la table où l'on compte.
  P.ligne(20, Y0 + (RANGS - 1) * PAS_Y + 16, 340, Y0 + (RANGS - 1) * PAS_Y + 16, { pas: 3.4, r: 0.6, c: "pale" });
  // Quarante billets d'un million, un par un.
  BILLETS.forEach(([x, y], k) => {
    const fin = k === BILLETS.length - 1;
    P.etape(fin ? "carillon" : "tic");
    billet(P, x, y, fin ? "rose" : "vert");
    if (fin) P.texte(180, 204, "40 M$", { police: "titre", taille: 32, c: "rose" });
  });
};

// Les billets s'allument tour à tour, comme on les compte.
export const vie: Vie = vies.tour(BILLETS, { filtre: (p) => p.e > 0, v: 7, ampl: 1.4 });
