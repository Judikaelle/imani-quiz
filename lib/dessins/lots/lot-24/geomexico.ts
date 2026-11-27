/* dbacd6bf-6720-4514-a858-b46881bf30e3 — Quelle est la capitale du Mexique ? → Mexico. Le lac Texcoco tracé de mémoire, l'île de Tenochtitlan près de sa rive ouest, puis la ville d'aujourd'hui qui pousse depuis l'île et déborde du lac asséché. */
import { dansPoly, distBord, dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geomexico";

// Projection simple : x suit la longitude × cos(19,5°), y suit −latitude.
const COS = Math.cos((19.5 * Math.PI) / 180), ECH = 420;
const pr = ([lat, lon]: [number, number]): [number, number] => [150 + (lon + 99.32) * COS * ECH, 25 + (19.7 - lat) * ECH];

// Une rive adoucie (Chaikin, deux passes) : un lac n'a pas d'angles.
const adoucir = (pts: [number, number][]): [number, number][] =>
  pts.flatMap(([x, y], k): [number, number][] => {
    const [u, v] = pts[(k + 1) % pts.length];
    return [[0.75 * x + 0.25 * u, 0.75 * y + 0.25 * v], [0.25 * x + 0.75 * u, 0.25 * y + 0.75 * v]];
  });
// L'ancienne rive du lac Texcoco (latitude, longitude).
const LAC = adoucir(adoucir(([
  [19.62, -99.06], [19.6, -98.99], [19.55, -98.94], [19.5, -98.9], [19.44, -98.92], [19.38, -98.95], [19.33, -98.99],
  [19.32, -99.05], [19.35, -99.08], [19.38, -99.12], [19.4, -99.16], [19.43, -99.18], [19.47, -99.18], [19.49, -99.13],
  [19.53, -99.1], [19.58, -99.09],
] as [number, number][]).map(pr)));
// L'île de Tenochtitlan, là où est aujourd'hui le centre historique.
const [IX, IY] = pr([19.435, -99.133]);
const IR = 8.5;
// La ville d'aujourd'hui : une tache irrégulière autour de l'île, qui laisse l'est du lac.
const [CX, CY] = pr([19.43, -99.13]);
const VILLE = (x: number, y: number) => {
  const a = Math.atan2(y - CY, x - CX);
  const r = 1 + 0.12 * Math.sin(3 * a + 0.4) + 0.07 * Math.sin(5 * a + 1.3);
  const dans = ((x - CX) / (70 * r)) ** 2 + ((y - CY) / (86 * r)) ** 2 <= 1;
  return dans && !(dansPoly(x, y, LAC) && x > 280) && dist(x, y, IX, IY) > IR + 2.5;
};
const CASE = 5;

export const dessin: Dessin = (P) => {
  // Le lac Texcoco : sa rive, et son eau.
  P.etape("souffle");
  P.trace(LAC, { ferme: true, pas: 1.8, r: 0.8, c: "bleu", t0: 0, t1: 0.3 });
  P.semer((x, y) => dansPoly(x, y, LAC), [190, 40, 330, 200], { d: 2.6, r: 0.55, c: "bleu", proba: (x, y) => 0.15 + 0.6 * Math.exp(-distBord(x, y, LAC) / 4) });
  // Tenochtitlan, sur son île.
  P.etape("goutte");
  P.disque(IX, IY, IR, { d: 1, r: 0.75, c: "encre" });
  P.ligne(IX - IR - 3, IY, 112, IY, { pas: 2.2, r: 0.5, c: "gris" });
  P.texte(108, IY + 4, "Tenochtitlan", { aligne: "right", police: "sans", gras: true, taille: 13, c: "encre" });
  // Mexico, qui pousse depuis l'île et déborde du lac.
  P.etape("carillon");
  for (let gx = 140; gx < 330; gx += CASE)
    for (let gy = 40; gy < 232; gy += CASE) {
      // Serrée près du centre, plus lâche vers les bords.
      if (!VILLE(gx + 2, gy + 2) || P.rng() > 0.85 - (0.45 * dist(gx, gy, IX, IY)) / 90) continue;
      const t = (0.45 * dist(gx, gy, IX, IY)) / 95;
      for (const [a, b] of [[1.3, 1.3], [2.7, 1.3], [1.3, 2.7], [2.7, 2.7]]) P.point(gx + a, gy + b, 0.62, "rose", t);
    }
  P.texte(108, 76, "Mexico", { aligne: "right", police: "titre", taille: 28, c: "rose" });
};

// La nuit tombe sur Mexico : chaque pâté s'allume à son rythme ; l'île reste posée.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const gx = Math.floor((p.x - 140) / CASE), gy = Math.floor((p.y - 40) / CASE);
  const phase = (gx * 12.9898 + gy * 78.233) % 6.283;
  return [0, 0, 1 + 0.45 * Math.max(0, Math.sin(t * 1.7 + phase)), 1];
};
