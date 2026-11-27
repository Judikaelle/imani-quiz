/* fe9ff3c7-90be-4c69-a6cf-b7e3c140b52f — Quel pays est le plus peuplé de tous les pays sans accès à la mer ? → L'Éthiopie. La Corne de l'Afrique : l'Éthiopie, puis l'Érythrée, indépendante en 1993, qui garde toute la côte de la mer Rouge ; au carillon, la frontière de l'Éthiopie se referme sans toucher la mer. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "ethiopieerythree";

/**
 * Le champ d'un polygone, calculé une fois sur une grille de demi-unités : `dedans` lit un masque
 * rempli par lignes de balayage, `bord` une distance au bord propagée en deux passes (chanfrein).
 */
const RES = 2;
function champ(pts: readonly (readonly [number, number])[]) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs)) - 2, y0 = Math.floor(Math.min(...ys)) - 2;
  const x1 = Math.ceil(Math.max(...xs)) + 2, y1 = Math.ceil(Math.max(...ys)) + 2;
  const W = (x1 - x0) * RES, H = (y1 - y0) * RES;
  const masque = new Uint8Array(W * H);
  const dist = new Float32Array(W * H).fill(1e9);
  for (let j = 0; j < H; j++) {
    const y = y0 + (j + 0.5) / RES;
    const coupes: number[] = [];
    for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
      const [[ax, ay], [bx, by]] = [pts[k], pts[i]];
      if (ay > y !== by > y) coupes.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
    }
    coupes.sort((a, b) => a - b);
    for (let q = 0; q + 1 < coupes.length; q += 2)
      for (let i = Math.max(0, Math.ceil((coupes[q] - x0) * RES - 0.5)); i < W && x0 + (i + 0.5) / RES < coupes[q + 1]; i++) masque[j * W + i] = 1;
  }
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const m = masque[j * W + i];
      if ((i > 0 && masque[j * W + i - 1] !== m) || (i < W - 1 && masque[j * W + i + 1] !== m) || (j > 0 && masque[(j - 1) * W + i] !== m) || (j < H - 1 && masque[(j + 1) * W + i] !== m)) dist[j * W + i] = 0.5;
    }
  const D = Math.SQRT2;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      let v = dist[j * W + i];
      if (i > 0) v = Math.min(v, dist[j * W + i - 1] + 1);
      if (j > 0) {
        v = Math.min(v, dist[(j - 1) * W + i] + 1);
        if (i > 0) v = Math.min(v, dist[(j - 1) * W + i - 1] + D);
        if (i < W - 1) v = Math.min(v, dist[(j - 1) * W + i + 1] + D);
      }
      dist[j * W + i] = v;
    }
  for (let j = H - 1; j >= 0; j--)
    for (let i = W - 1; i >= 0; i--) {
      let v = dist[j * W + i];
      if (i < W - 1) v = Math.min(v, dist[j * W + i + 1] + 1);
      if (j < H - 1) {
        v = Math.min(v, dist[(j + 1) * W + i] + 1);
        if (i < W - 1) v = Math.min(v, dist[(j + 1) * W + i + 1] + D);
        if (i > 0) v = Math.min(v, dist[(j + 1) * W + i - 1] + D);
      }
      dist[j * W + i] = v;
    }
  const case_ = (x: number, y: number) => {
    const i = Math.floor((x - x0) * RES), j = Math.floor((y - y0) * RES);
    return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
  };
  return {
    boite: [x0, y0, x1, y1] as [number, number, number, number],
    dedans: (x: number, y: number) => {
      const k = case_(x, y);
      return k >= 0 && masque[k] === 1;
    },
    bord: (x: number, y: number) => {
      const k = case_(x, y);
      return k < 0 ? 1e9 : dist[k] / RES;
    },
  };
}

// Projection simple : x suit la longitude × cos 11°, y suit −latitude ; 13,5 unités par degré.
const K = 13.5, COS = Math.cos((11 * Math.PI) / 180);
const pr = (lon: number, lat: number): [number, number] => [78 + (lon - 33) * K * COS, 14 + (18.6 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(([lon, lat]) => pr(lon, lat));

// De mémoire, en (longitude, latitude). La frontière de l'Éthiopie et de l'Érythrée, d'ouest en est :
// le Setit, le Mereb, puis la descente vers Djibouti.
const FRONTIERE: [number, number][] = [
  [36.43, 14.3], [37.0, 14.25], [37.55, 14.1], [38.0, 14.5], [38.45, 14.42], [39.0, 14.65], [39.6, 14.5], [40.05, 14.45], [40.5, 14.05], [41.2, 13.4],
  [41.7, 13.0], [42.4, 12.47],
];
// L'Éthiopie : cette frontière, puis Djibouti, la Somalie (et la ligne de l'Ogaden), le Kenya, le Soudan du Sud, le Soudan.
const ETHIOPIE = carte([
  ...FRONTIERE,
  [41.8, 11.75], [42.0, 11.1], [42.9, 10.98], [43.4, 10.2], [44.0, 9.0], [45.0, 8.6], [46.95, 8.0], [48.0, 8.0], [47.0, 7.0], [46.0, 6.0],
  [45.0, 4.95], [44.0, 4.9], [43.0, 4.5], [41.9, 3.98], [40.8, 4.2], [39.85, 3.85], [39.05, 3.52], [38.5, 3.6], [37.9, 4.0], [36.85, 4.45],
  [36.0, 4.45], [35.9, 4.62], [35.3, 5.5], [34.9, 6.5], [34.0, 7.2], [33.7, 7.7], [33.0, 8.0], [33.2, 8.4], [34.1, 8.6], [34.1, 9.6],
  [34.3, 10.6], [34.6, 10.9], [35.0, 11.5], [35.4, 12.3], [36.15, 12.95], [36.4, 13.5],
]);
// Sa côte, de la frontière du Soudan à celle de Djibouti : Massaoua, le golfe de Zula, Assab.
const COTE_ERYTHREE: [number, number][] = [
  [38.6, 18.0], [38.9, 17.4], [39.2, 16.5], [39.3, 15.9], [39.45, 15.6], [39.65, 15.25], [39.9, 15.45], [40.3, 15.0], [40.9, 14.65], [41.5, 13.9],
  [42.0, 13.6], [42.74, 13.0], [43.12, 12.71],
];
// L'Érythrée : la côte, Djibouti, la frontière à rebours, le Soudan.
const ERYTHREE = carte([...COTE_ERYTHREE, [42.4, 12.47], ...[...FRONTIERE].reverse().slice(1), [36.55, 15.0], [36.95, 16.3], [37.4, 17.0], [38.1, 17.5]]);
// Djibouti, petit, sur la côte.
const DJIBOUTI = carte([
  [43.12, 12.71], [43.35, 12.4], [43.4, 12.0], [43.2, 11.85], [42.8, 11.75], [42.55, 11.55], [42.8, 11.55], [43.15, 11.58], [43.25, 11.47], [42.9, 10.98],
  [42.0, 11.1], [41.8, 11.75], [42.4, 12.47],
]);
// La côte africaine, du Soudan au Somaliland ; en face, la péninsule Arabique.
const COTE_AFRIQUE = carte([
  [37.7, 18.6], ...COTE_ERYTHREE, [43.35, 12.4], [43.4, 12.0], [43.2, 11.85], [42.8, 11.75], [42.55, 11.55], [42.8, 11.55], [43.15, 11.58], [43.47, 11.35],
  [44.0, 10.7], [44.4, 10.4], [45.0, 10.44], [45.8, 10.8], [46.6, 10.9], [48.2, 11.15], [49.0, 11.3],
]);
const COTE_ARABIE = carte([
  [49.0, 14.3], [48.0, 13.9], [47.0, 13.6], [46.0, 13.3], [45.03, 12.8], [44.0, 12.65], [43.45, 12.65], [43.25, 13.32], [42.95, 14.8], [42.75, 15.7],
  [42.8, 16.3], [42.55, 16.9], [41.4, 18.6],
]);
const MER = [...COTE_AFRIQUE, ...COTE_ARABIE];

const moyenne = (pts: [number, number][]): [number, number] => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
const [EX, EY] = pr(39.6, 8.6);
const [CX, CY] = moyenne(ETHIOPIE);

export const dessin: Dessin = (P) => {
  const mer = champ(MER), eth = champ(ETHIOPIE), ery = champ(ERYTHREE);
  // Le décor : la mer Rouge et le golfe d'Aden, Djibouti et la côte voisine.
  P.semer(mer.dedans, mer.boite, { d: 2.2, r: 0.55, c: "bleu", proba: (x, y) => 0.25 + 0.75 * Math.exp(-mer.bord(x, y) / 3) });
  P.trace(COTE_ARABIE, { pas: 2.2, r: 0.6, c: "gris" });
  P.trace(DJIBOUTI, { ferme: true, pas: 2.4, r: 0.55, c: "gris" });
  // L'Éthiopie, immense, et peuplée.
  P.etape("souffle");
  P.semer(eth.dedans, eth.boite, {
    d: 1.8,
    r: 0.68,
    c: "orange",
    proba: (x, y) => 0.3 + 0.7 * Math.exp(-eth.bord(x, y) / 3),
    t: (_x, y) => (0.3 * (eth.boite[3] - y)) / (eth.boite[3] - eth.boite[1]),
  });
  // 1993 : l'Érythrée, indépendante, prend toute la côte.
  P.etape("tonnerre");
  P.trace(ERYTHREE, { ferme: true, pas: 1.4, r: 0.8, c: "encre", t0: 0, t1: 0.3 });
  P.semer(ery.dedans, ery.boite, { d: 1.6, r: 0.65, c: "gris", proba: (x, y) => 0.35 + 0.65 * Math.exp(-ery.bord(x, y) / 2.5) });
  P.texte(...pr(35.5, 17.0), "1993", { police: "sans", gras: true, taille: 16, c: "encre" });
  // L'Éthiopie se referme : une frontière tout autour, pas un mètre de côte.
  P.etape("carillon");
  P.trace(ETHIOPIE, { ferme: true, pas: 1.3, r: 0.9, c: "rose", t0: 0, t1: 0.45 });
  P.texte(EX, EY, "Éthiopie", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Une lueur fait le tour de la frontière fermée de l'Éthiopie ; la mer clapote à côté, sans l'atteindre.
const lueur = vies.lueur(CX, CY, { filtre: (p) => p.e === 3, v: 0.25, ampl: 0.8 });
export const vie: Vie = (p, i, t) => {
  if (p.e === 0 && p.c === "bleu") return [0, 0.8 * Math.sin(t * 1.3 - p.x * 0.06), 1, 1];
  return lueur(p, i, t);
};
