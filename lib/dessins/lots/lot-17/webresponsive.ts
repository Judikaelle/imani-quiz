/* b0ffe062-75c7-46a0-8692-ebbb72f21b0d — Quelle est la différence entre un site « responsive » et une application « native » ? → Le responsive s'adapte à la taille de l'écran, le natif est conçu pour un système précis. Les trois mêmes blocs d'une page se réarrangent sur un téléphone, une tablette et un grand écran ; à côté, l'appli native, enfermée dans son téléphone, se sert de la caméra de l'appareil. */
import { aplat, rect, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "webresponsive";

const SOL = 168;
type Boite = [number, number, number, number];
// Les trois écrans du site : x0, y0, x1, y1 de la vitre.
const TEL: Boite = [24, 108, 56, SOL];
const TAB: Boite = [70, 96, 124, SOL];
const MON: Boite = [138, 92, 240, 154];
const NATIF: Boite = [282, 92, 322, SOL];
const BLOCS: Couleur[] = ["bleu", "jaune", "vert"];

/** Un appareil : son cadre arrondi, serré. */
function cadre(P: Pinceau, [x0, y0, x1, y1]: Boite, rayon: number, c: Couleur = "encre") {
  const pts: [number, number][] = [];
  const coins: [number, number, number][] = [[x1 - rayon, y0 + rayon, -Math.PI / 2], [x1 - rayon, y1 - rayon, 0], [x0 + rayon, y1 - rayon, Math.PI / 2], [x0 + rayon, y0 + rayon, Math.PI]];
  for (const [cx, cy, a0] of coins) for (let k = 0; k <= 6; k++) pts.push([cx + rayon * Math.cos(a0 + (k * Math.PI) / 12), cy + rayon * Math.sin(a0 + (k * Math.PI) / 12)]);
  P.trace(pts, { ferme: true, pas: 1.5, r: 0.85, c, t0: 0, t1: 0.15 });
}

/** Les trois mêmes blocs de la page, rangés dans la vitre selon sa largeur. */
function page(P: Pinceau, [x0, y0, x1, y1]: Boite, colonnes: 1 | 2 | 3) {
  const m = 4, g = 3;
  const [l, h] = [x1 - x0 - 2 * m, y1 - y0 - 2 * m];
  // L'en-tête, puis les blocs.
  P.ligne(x0 + m, y0 + m + 1, x1 - m, y0 + m + 1, { pas: 1.6, r: 0.75, c: "gris", t0: 0.1, t1: 0.15 });
  const haut = y0 + m + 5;
  const reste = h - 5;
  const cases: Boite[] =
    colonnes === 1
      ? [0, 1, 2].map((k): Boite => [x0 + m, haut + (k * reste) / 3, x1 - m, haut + ((k + 1) * reste) / 3 - g])
      : colonnes === 2
        ? [
            [x0 + m, haut, x0 + m + l / 2 - g / 2, haut + reste * 0.55 - g],
            [x0 + m + l / 2 + g / 2, haut, x1 - m, haut + reste * 0.55 - g],
            [x0 + m, haut + reste * 0.55, x1 - m, haut + reste - g],
          ]
        : [0, 1, 2].map((k): Boite => [x0 + m + (k * (l + g)) / 3, haut, x0 + m + ((k + 1) * (l + g)) / 3 - g, haut + reste - g]);
  cases.forEach(([a, b, c, d], k) => aplat(P, rect(a, b, c, d), BLOCS[k], { d: 1.3, r: 0.6, fond: 0.18, bord: 1.2, t0: 0.15 + 0.05 * k, t1: 0.25 + 0.05 * k }));
}

const CENTRES: [number, number][] = [TEL, TAB, MON].map(([a, b, c, d]): [number, number] => [(a + c) / 2, (b + d) / 2]);
const DECLENCHEUR: [number, number] = [(NATIF[0] + NATIF[2]) / 2, NATIF[3] - 12];

export const dessin: Dessin = (P) => {
  // Le décor : la table où tout est posé, et le trait qui sépare les deux mondes.
  P.ligne(14, SOL + 2, 248, SOL + 2, { pas: 3.4, r: 0.55, c: "pale" });
  P.ligne(274, SOL + 2, 330, SOL + 2, { pas: 3.4, r: 0.55, c: "pale" });
  P.ligne(261, 84, 261, 196, { pas: 4, r: 0.5, c: "pale" });
  // Le site : la même page, sur trois largeurs d'écran.
  P.etape("goutte");
  cadre(P, TEL, 5);
  page(P, [TEL[0] + 1, TEL[1] + 5, TEL[2] - 1, TEL[3] - 5], 1);
  P.etape("goutte");
  cadre(P, TAB, 5);
  page(P, [TAB[0] + 2, TAB[1] + 4, TAB[2] - 2, TAB[3] - 4], 2);
  P.etape("goutte");
  cadre(P, MON, 3);
  page(P, [MON[0] + 2, MON[1] + 2, MON[2] - 2, MON[3] - 2], 3);
  P.ligne((MON[0] + MON[2]) / 2, MON[3], (MON[0] + MON[2]) / 2, SOL - 2, { pas: 1.6, r: 0.8, c: "encre" });
  P.ligne((MON[0] + MON[2]) / 2 - 16, SOL, (MON[0] + MON[2]) / 2 + 16, SOL, { pas: 1.5, r: 0.85, c: "encre" });
  P.texte(132, 198, "responsive", { police: "sans", gras: true, taille: 16, c: "bleu" });
  // L'appli native : née pour ce téléphone, elle prend la main sur sa caméra.
  P.etape("carillon");
  cadre(P, NATIF, 6);
  const [x0, y0, x1, y1] = NATIF;
  P.cercle((x0 + x1) / 2, y0 + 5, 1.6, { pas: 1, r: 0.6, c: "rose" });
  // Le viseur : quatre coins, et le déclencheur.
  const [a, b, c, d] = [x0 + 7, y0 + 14, x1 - 7, y1 - 24];
  for (const [px, py, sx, sy] of [[a, b, 1, 1], [c, b, -1, 1], [c, d, -1, -1], [a, d, 1, -1]]) P.trace([[px + sx * 7, py], [px, py], [px, py + sy * 7]], { pas: 1.3, r: 0.75, c: "encre", t0: 0.1, t1: 0.2 });
  P.cercle((a + c) / 2, (b + d) / 2, 5, { pas: 1.4, r: 0.6, c: "rose" });
  P.disque(DECLENCHEUR[0], DECLENCHEUR[1], 5, { d: 1, r: 0.7, c: "rose", t0: 0.2, t1: 0.25 });
  P.texte((x0 + x1) / 2, 198, "native", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Les trois écrans s'allument tour à tour ; dans l'appli, le déclencheur bat comme un clic.
export const vie: Vie = vies.selon(
  [(p) => p.e === 4 && p.c === "rose" && p.y > NATIF[3] - 20, vies.respire(DECLENCHEUR[0], DECLENCHEUR[1], { ampl: 0.12, v: 3 })],
  [(p) => p.e >= 1 && p.e <= 3 && p.c !== "encre", vies.tour(CENTRES, { v: 1.2, ampl: 1.45 })],
);
