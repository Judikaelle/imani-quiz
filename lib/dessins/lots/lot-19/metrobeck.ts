/* e91b31ac-0434-493d-af36-33a56dc21c41 — Quel plan de transport, dessiné par Harry Beck sans respecter les distances réelles, est devenu un modèle de lisibilité imité dans le monde entier ? → Le plan du métro de Londres. À gauche, trois lignes et la Tamise comme sur le terrain, tordues et inégales ; à droite, les mêmes redressées à l'horizontale, à la verticale et à 45°, stations à pas égaux : le plan de Beck. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "metrobeck";

type Trace = [number, number][];
// Sur le terrain : trois lignes tordues et la Tamise qui serpente.
const VRAI: { a: Trace; b: Trace; c: Trace; tamise: Trace } = {
  a: [[22, 92], [48, 84], [72, 98], [98, 90], [124, 98], [146, 86], [164, 102]],
  b: [[96, 26], [86, 58], [98, 90], [88, 124], [100, 160], [90, 212]],
  c: [[26, 204], [52, 184], [60, 158], [88, 130], [118, 112], [126, 96], [148, 70], [162, 36]],
  tamise: [[20, 152], [44, 140], [68, 162], [92, 172], [114, 148], [134, 140], [150, 164], [166, 170]],
};
// Chez Beck : les mêmes, en droites à 0°, 90° et 45°.
const BECK: { a: Trace; b: Trace; c: Trace; tamise: Trace } = {
  a: [[200, 94], [340, 94]],
  b: [[250, 26], [250, 212]],
  c: [[206, 206], [270, 142], [270, 70], [304, 36]],
  tamise: [[196, 168], [222, 168], [236, 182], [286, 182], [300, 168], [340, 168]],
};
const CROISEMENTS: [number, number][] = [[250, 94], [250, 162], [270, 94]];

/** Une ligne de métro : un trait serré, et ses stations, à pas égaux chez Beck, au hasard du terrain sinon. */
function ligne(P: Pinceau, pts: Trace, c: Couleur, r: number, stations: number[]) {
  P.trace(pts, { pas: 1.3, r, c, t0: 0, t1: 0.3 });
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  for (const s of stations) {
    const d = s * cum[cum.length - 1];
    let j = 1;
    while (j < pts.length - 1 && cum[j] < d) j++;
    const u = (d - cum[j - 1]) / (cum[j] - cum[j - 1] || 1);
    const [x, y] = [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * u, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * u];
    P.point(x, y, r + 0.9, c, 0.3 * s);
  }
}
const REGULIERES = (n: number) => Array.from({ length: n }, (_, k) => (k + 0.5) / n);

export const dessin: Dessin = (P) => {
  // Le terrain : tout en gris, la Tamise en bleu pâle, les stations serrées au centre.
  P.etape("souffle");
  ligne(P, VRAI.tamise, "bleu", 0.55, []);
  const serrees = [0.08, 0.3, 0.42, 0.5, 0.56, 0.62, 0.9];
  for (const t of [VRAI.a, VRAI.b, VRAI.c]) ligne(P, t, "gris", 0.75, serrees);
  // Entre les deux, le geste : on redresse.
  P.etape("goutte");
  for (const s of [-1, 1]) P.ligne(186, 120, 179, 120 + 7 * s, { pas: 1.3, r: 0.85, c: "gris" });
  P.ligne(172, 120, 186, 120, { pas: 1.3, r: 0.85, c: "gris" });
  // Le plan de Beck, ligne par ligne.
  P.etape("goutte");
  ligne(P, BECK.a, "rouge", 1.05, REGULIERES(7));
  P.etape("goutte");
  ligne(P, BECK.b, "encre", 1.05, REGULIERES(7));
  P.etape("goutte");
  ligne(P, BECK.c, "indigo", 1.05, REGULIERES(7));
  // La Tamise, droite elle aussi, et les correspondances.
  P.etape("carillon");
  P.trace(BECK.tamise, { pas: 1.1, r: 0.7, c: "bleu", t0: 0, t1: 0.25 });
  for (const [x, y] of CROISEMENTS) P.cercle(x, y, 5, { pas: 1.1, r: 0.75, c: "encre" });
};

// Des rames roulent sur les lignes de Beck : une lueur file le long de chacune.
export const vie: Vie = (p, _i, t) => {
  if (p.x < 192 || p.e < 3) return [0, 0, 1, 1];
  const onde = (q: number, v: number, long: number) => {
    const u = ((q - t * v) % long + long) % long;
    return 1 + 0.9 * Math.exp(-(Math.min(u, long - u) ** 2) / 40);
  };
  if (p.c === "rouge") return [0, 0, onde(p.x, 55, 170), 1];
  if (p.c === "encre" && p.e === 4) return [0, 0, onde(p.y, -48, 210), 1];
  if (p.c === "indigo") return [0, 0, onde(p.x - p.y, 60, 360), 1];
  return [0, 0, 1, 1];
};
