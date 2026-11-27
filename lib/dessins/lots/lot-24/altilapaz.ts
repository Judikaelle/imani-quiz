/* b8e217bd-7dd1-472a-93cd-e3a594e370fd — Quelle ville d'Amérique du Sud, à plus de 3 600 mètres d'altitude, passe pour la plus haute capitale du monde ? → La Paz (Bolivie). Une coupe à l'échelle, depuis la mer : le haut plateau d'El Alto à 4 000 m, et La Paz au fond de sa cuvette, à 3 650 m. */
import { boite, distBord, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "altilapaz";

/** Un polygone découpé en rangées d'un demi-pixel, calculées une fois : `dedans` ne fait plus que compter des croisements. */
function rangees(pts: readonly (readonly number[])[]): (x: number, y: number) => boolean {
  const ys = pts.map((p) => p[1]);
  const y0 = Math.floor(Math.min(...ys) * 2), y1 = Math.ceil(Math.max(...ys) * 2);
  const lignes: number[][] = [];
  for (let k = y0; k <= y1; k++) {
    const y = k / 2, xs: number[] = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if (yi > y !== yj > y) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
    }
    lignes.push(xs.sort((a, b) => a - b));
  }
  return (x, y) => {
    const xs = lignes[Math.round(y * 2) - y0];
    if (!xs) return false;
    let n = 0;
    for (const c of xs) if (c < x) n++;
    return n % 2 === 1;
  };
}

// L'échelle verticale, juste : 0 m en y = 220, 4 000 m en y = 40.
const MER = 220;
const K = 180 / 4000;
const yDe = (m: number) => MER - K * m;
const HAUT = yDe(4000);
const FOND = yDe(3650);
// La cuvette : ses bords sur le plateau, son fond plat.
const BORD_G = 172, FOND_G = 204, FOND_D = 266, BORD_D = 298;
const MASSIF: [number, number][] = [
  [56, MER], [70, 160], [86, 96], [100, 58], [114, HAUT],
  [BORD_G, HAUT], [FOND_G, FOND], [FOND_D, FOND], [BORD_D, HAUT],
  [318, HAUT], [330, 70], [342, 104], [342, MER],
];
const DANS_MASSIF = rangees(MASSIF);
// Les maisons : El Alto sur le rebord, La Paz au fond.
const EL_ALTO = Array.from({ length: 7 }, (_, k): [number, number] => [124 + k * 7.5, HAUT]);
const LA_PAZ = Array.from({ length: 8 }, (_, k): [number, number] => [210 + k * 7.4, FOND]);

function maison(P: Pinceau, x: number, sol: number, h: number, c: Couleur, dt: number) {
  P.semer((px, py) => Math.abs(px - x) <= 2.6 && py <= sol - 0.6 && py >= sol - h, [x - 2.7, sol - h, x + 2.7, sol], { d: 0.9, r: 0.62, c, t: () => dt });
}

export const dessin: Dessin = (P) => {
  // Le décor : la mer, au niveau zéro.
  P.semer((x, y) => y >= MER && y <= MER + 6 && x < 56 - (y - MER), [18, MER, 58, MER + 6], { d: 1.6, r: 0.6, c: "bleu" });
  P.ligne(18, MER, 342, MER, { pas: 3.4, r: 0.55, c: "pale" });
  // Le massif, de la mer au haut plateau.
  P.etape("souffle");
  // Un aplat : grains serrés au bord, clairsemés dedans.
  P.semer(DANS_MASSIF, boite(MASSIF), {
    d: 1.7,
    r: 0.7,
    c: "gris",
    proba: (x, y) => 0.14 + 0.86 * Math.exp(-distBord(x, y, MASSIF) / 3),
    t: (x) => (0.35 * (x - 56)) / 286,
  });
  // El Alto, sur le plateau, à 4 000 m.
  P.etape("goutte");
  EL_ALTO.forEach(([x, y], k) => maison(P, x, y, 6 + ((k * 7) % 3), "encre", 0.03 * k));
  P.texte(104, HAUT - 4, "4 000 m", { aligne: "right", police: "sans", gras: true, taille: 14, c: "encre" });
  // La Paz, au fond de la cuvette : 3 650 m.
  P.etape("carillon");
  LA_PAZ.forEach(([x, y], k) => maison(P, x, y, 7 + ((k * 5) % 4), "rose", 0.03 * k));
  P.texte(236, FOND + 30, "3 650 m", { police: "titre", taille: 24, c: "rose" });
};

// Les fenêtres de La Paz s'allument l'une après l'autre, au fond de la cuvette.
export const vie: Vie = vies.tour(
  LA_PAZ.map(([x, y]) => [x, y - 3]),
  { filtre: (p) => p.c === "rose", v: 4, ampl: 1.45 },
);
