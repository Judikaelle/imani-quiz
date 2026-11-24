/* 30a541aa-7084-4336-814e-58bd46f06314 — Quel pays possède le plus grand nombre de fuseaux horaires sur un territoire d'un seul tenant, sans compter les territoires d'outre-mer ? → La Russie. La Russie d'un seul tenant se découpe en dix bandes, de UTC+3 à UTC+12, comptées une à une ; Kaliningrad, l'exclave, reste à part, grisée. */
import { dansPoly, distBord, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "fuseauxrussie";
// Une carte grossière : longitude et latitude vers la toile (le nord en haut).
const X = (lon: number) => 40 + (lon - 28) * 1.85;
const Y = (lat: number) => 18 + (78 - lat) * 4.4;
const RUSSIE = (
  [
    [28, 60], [30, 64], [33, 69.3], [41, 67.8], [40, 64.6], [44, 68.4], [55, 68.6], [66, 69.6], [70, 73.2], [80, 72.5],
    [88, 75.5], [104, 77.7], [114, 74], [130, 71.5], [145, 72.3], [160, 69.6], [172, 69.9], [190, 66.2], [178, 64.4],
    [171, 60.5], [163, 59.8], [156.7, 51], [156, 57.5], [143, 59.3], [138, 54], [141, 48.5], [132, 43], [134.5, 48],
    [120, 53.2], [117, 50], [100, 51.5], [88, 49.5], [80, 51], [70, 55], [61, 54], [50, 51.2], [47, 46.5], [40, 43.5],
    [38, 47], [39.6, 50], [35, 52], [31.5, 54], [28, 56.8],
  ] as const
).map(([lon, lat]) => [X(lon), Y(lat)] as [number, number]);
// Dix bandes égales en longitude, de 28° E à 190° E (−170°) : un schéma, pas le tracé légal des fuseaux.
const N = 10, L0 = 28, L1 = 190;
const bande = (k: number): [number, number] => [X(L0 + ((L1 - L0) * k) / N), X(L0 + ((L1 - L0) * (k + 1)) / N)];
const CENTRES = Array.from({ length: N }, (_, k) => [(bande(k)[0] + bande(k)[1]) / 2, Y(62)]);
const KX = X(21), KY = Y(54.7);
export const dessin: Dessin = (P) => {
  // Le décor : Kaliningrad, à l'écart du reste, en gris.
  P.disque(KX, KY, 4.5, { d: 1.2, r: 0.7, c: "gris" });
  // La Russie, par son contour.
  P.etape("souffle");
  P.trace(RUSSIE, { ferme: true, pas: 2, r: 0.85, c: "encre", t0: 0, t1: 0.3 });
  // Les dix fuseaux, d'ouest en est.
  for (let k = 0; k < N; k++) {
    P.etape(k === N - 1 ? "carillon" : "tic");
    const [a, b] = bande(k);
    P.semer((x, y) => x >= a + 1.6 && x <= b - 1.6 && dansPoly(x, y, RUSSIE) && distBord(x, y, RUSSIE) > 1.8, [a, 10, b, 200], {
      d: 1.45,
      r: 0.8,
      c: k % 2 ? "violet" : "bleu",
      proba: (x) => 0.45 + 0.55 * Math.exp(-Math.min(x - a, b - x) / 2.2),
    });
    if (k === 0) P.texte(X(L0) - 6, 214, "UTC+3", { aligne: "left", police: "sans", gras: true, taille: 13, c: "gris" });
  }
  P.texte(X(L1) + 4, 214, "UTC+12", { aligne: "right", police: "sans", gras: true, taille: 13, c: "gris" });
  P.texte(180, 214, "10", { police: "titre", taille: 34, c: "rose" });
};
// Midi passe d'un fuseau au suivant, d'est en ouest, comme le soleil.
export const vie: Vie = vies.tour([...CENTRES].reverse(), { filtre: (p) => p.c === "bleu" || p.c === "violet", v: 2.2, ampl: 1.6 });
