/* 3dd4c568-6748-4912-8c8e-541274395037 — Quel ouvrage de 155 km, élevé par la RDA, encerclait entièrement la partie occidentale d'une ville coupée en deux ? → Le mur de Berlin. La RDA tout autour, Berlin-Est à côté, et Berlin-Ouest au milieu : le mur se referme sur elle, tronçon par tronçon, jusqu'aux 155 km. */
import { borne, dansPoly, distBord, nuage, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "berlinilot";

// Berlin-Ouest, à main levée : la bosse de Spandau au nord-ouest, le lobe sud, la frontière avec l'Est à droite.
const OUEST: [number, number][] = [
  [92, 34], [126, 24], [156, 36], [176, 28], [200, 44], [210, 68], [202, 94], [216, 116], [208, 140], [218, 164],
  [204, 188], [176, 198], [160, 216], [130, 206], [110, 190], [84, 194], [68, 172], [78, 146], [58, 122], [66, 96], [56, 70], [76, 52],
];
// Le mur en six tronçons, d'un sommet à l'autre : le dernier referme la boucle.
const TRONCONS = [[0, 4], [4, 8], [8, 12], [12, 16], [16, 19], [19, 22]];
const CX = 138, CY = 120;
// L'étiquette au milieu de l'île, gardée libre de points.
const libre = (x: number, y: number) => Math.abs(x - CX) < 50 && Math.abs(y - CY) < 12;

export const dessin: Dessin = (P) => {
  // La RDA tout autour : plus serrée contre l'île, qui s'en détache.
  P.etape("souffle");
  P.semer((x, y) => !dansPoly(x, y, OUEST) && distBord(x, y, OUEST) > 4 && (x - 180) ** 2 / 175 ** 2 + (y - 120) ** 2 / 118 ** 2 < 1, [6, 2, 354, 238], {
    d: 3,
    r: 0.6,
    c: "gris",
    proba: (x, y) => 0.12 + 0.7 * Math.exp(-distBord(x, y, OUEST) / 16),
    t: (x, y) => (0.4 * Math.hypot(x - CX, y - CY)) / 190,
  });

  // Berlin-Est, la ville d'à côté.
  P.etape("goutte");
  nuage(P, [266, 112], "gris", 42);

  // Berlin-Ouest : une ville entière, au milieu.
  P.etape("souffle");
  P.semer((x, y) => dansPoly(x, y, OUEST) && distBord(x, y, OUEST) > 3 && !libre(x, y), [56, 24, 218, 216], {
    d: 2.6,
    r: (x, y) => 0.5 + 0.35 * borne(1 - Math.hypot(x - CX, y - CY) / 90),
    c: "encre",
    proba: (x, y) => 0.25 + 0.5 * borne(1 - Math.hypot(x - CX, y - CY) / 95),
    t: (x, y) => (0.3 * Math.hypot(x - CX, y - CY)) / 95,
  });
  P.texte(CX, CY + 1, "Berlin-Ouest", { police: "sans", gras: true, taille: 14, c: "encre" });

  // Le mur, tronçon par tronçon ; le dernier referme la boucle.
  TRONCONS.forEach(([a, b], k) => {
    const fin = k === TRONCONS.length - 1;
    P.etape(fin ? "carillon" : "tic");
    const pts = Array.from({ length: b - a + 1 }, (_, j) => OUEST[(a + j) % OUEST.length]);
    P.trace(pts, { pas: 1.3, r: 1.05, c: "rose", t0: 0, t1: 0.25 });
    if (fin) P.texte(300, 210, "155 km", { police: "titre", taille: 28, c: "rose" });
  });
};

// Une lueur fait le tour du mur, comme une ronde.
export const vie: Vie = vies.lueur(CX, CY, { filtre: (p) => p.c === "rose", v: 0.18, ampl: 0.8 });
