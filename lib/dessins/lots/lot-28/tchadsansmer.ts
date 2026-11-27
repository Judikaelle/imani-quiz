/* d8e33ede-1503-49bb-9d58-527eb0889226 — Avec environ 1 284 000 km², quel est le plus grand pays enclavé (sans accès à la mer) d'Afrique ? → Tchad. Le Niger puis le Tchad, côte à côte sur la même carte et loin de la mer : deux pays presque aussi grands l'un que l'autre, et le Tchad, un peu plus grand, au carillon. */
import { distSeg, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "tchadsansmer";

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

// Projection simple : x suit la longitude × cos 14°, y suit −latitude ; 9,6 unités par degré.
const K = 9.6, COS = Math.cos((14 * Math.PI) / 180);
const pr = (lon: number, lat: number): [number, number] => [62 + lon * K * COS, 14 + (24 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(([lon, lat]) => pr(lon, lat));

// Le Niger, de mémoire (longitude, latitude) : la frontière du Mali, la diagonale algérienne, la Libye,
// le Tchad, le Nigeria, le Bénin et le fleuve, le Burkina.
const NIGER = carte([
  [0.16, 14.95], [0.95, 14.97], [3.5, 15.35], [4.25, 16.0], [4.25, 19.15], [5.8, 20.0], [7.5, 20.95], [11.99, 23.52], [13.5, 23.0], [14.2, 22.6],
  [15.1, 23.0], [16.0, 23.45], [15.7, 20.4], [15.5, 18.0], [15.3, 16.8], [14.4, 15.5], [13.6, 14.4], [13.6, 13.7], [12.5, 13.1], [10.7, 13.4],
  [9.0, 12.85], [7.8, 13.3], [6.8, 13.1], [5.5, 13.85], [4.1, 13.5], [3.6, 11.7], [2.4, 12.2], [2.3, 12.7], [1.5, 13.0], [1.0, 13.3],
  [0.6, 13.7], [0.2, 14.4],
]);
// Le Tchad : la diagonale libyenne, le Soudan, la Centrafrique, le Cameroun par le Logone et le Chari, le lac, le Niger.
const TCHAD = carte([
  [16.0, 23.45], [24.0, 19.5], [24.0, 15.7], [23.0, 15.7], [22.4, 14.1], [22.5, 13.2], [21.9, 12.6], [22.2, 12.0], [22.9, 11.4], [22.9, 10.9],
  [21.7, 10.6], [20.0, 9.1], [18.9, 8.9], [18.6, 8.0], [17.0, 7.9], [16.2, 7.5], [15.5, 7.5], [15.2, 8.0], [14.4, 9.0], [13.95, 9.6],
  [15.0, 10.0], [15.1, 10.5], [14.9, 11.5], [15.05, 12.1], [14.5, 12.9], [14.1, 13.1], [13.6, 13.7], [13.6, 14.4], [14.4, 15.5], [15.3, 16.8],
  [15.5, 18.0], [15.7, 20.4],
]);
// La côte du golfe de Guinée, la mer la plus proche : de la Côte d'Ivoire au Cameroun.
const COTE = carte([
  [-4.2, 5.2], [-3.0, 5.1], [-2.1, 4.75], [-1.0, 5.1], [-0.2, 5.55], [1.23, 6.13], [2.43, 6.35], [3.4, 6.45], [4.5, 6.2], [5.2, 5.6], [5.6, 4.9], [6.0, 4.3], [7.0, 4.4], [8.3, 4.6], [9.0, 4.0], [9.7, 3.9], [9.9, 2.95], [9.8, 2.2],
]);

// Le Tchad (1 284 000 km²) devance le Niger (1 267 000) de 1,3 % : à la même échelle, il doit rester le plus grand, de peu.
const aire = (pts: [number, number][]) => Math.abs(pts.reduce((s, [x, y], k) => { const [x2, y2] = pts[(k + 1) % pts.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
const RAPPORT = aire(TCHAD) / aire(NIGER);
if (RAPPORT < 1 || RAPPORT > 1.06) throw new Error(`tchadsansmer : le Tchad fait ${RAPPORT.toFixed(3)} Niger`);

const centre = (pts: [number, number][]): [number, number] => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
const [TX, TY] = pr(18.6, 14.6);
const [NX, NY] = pr(8.6, 17.4);

const aLaCote = (x: number, y: number) => COTE.slice(1).reduce((m, b, k) => Math.min(m, distSeg(x, y, COTE[k], b)), Infinity);

export const dessin: Dessin = (P) => {
  const niger = champ(NIGER), tchad = champ(TCHAD);
  // Le décor : la mer la plus proche, loin au sud, qui pâlit vers le large.
  P.trace(COTE, { pas: 2.2, r: 0.75, c: "bleu" });
  const mer = champ([...COTE, pr(-4.2, 2.2)]);
  P.semer(mer.dedans, mer.boite, { d: 2.6, r: 0.55, c: "bleu", proba: (x, y) => 0.08 + 0.92 * Math.exp(-aLaCote(x, y) / 9) });
  // Le Niger, immense et désertique.
  P.etape("souffle");
  P.trace(NIGER, { ferme: true, pas: 1.5, r: 0.8, c: "orange", t0: 0, t1: 0.3 });
  P.semer(niger.dedans, niger.boite, {
    d: 1.9,
    r: 0.65,
    c: "orange",
    proba: (x, y) => 0.3 + 0.7 * Math.exp(-niger.bord(x, y) / 3),
    t: (x) => (0.3 * (x - niger.boite[0])) / (niger.boite[2] - niger.boite[0]),
  });
  P.texte(NX, NY, "Niger", { police: "sans", gras: true, taille: 15, c: "gris" });
  // Le Tchad, à côté : à peine plus grand, et lui aussi sans mer.
  P.etape("carillon");
  P.trace(TCHAD, { ferme: true, pas: 1.4, r: 0.85, c: "rose", t0: 0, t1: 0.3 });
  P.semer(tchad.dedans, tchad.boite, {
    d: 1.8,
    r: 0.68,
    c: "rose",
    proba: (x, y) => 0.32 + 0.68 * Math.exp(-tchad.bord(x, y) / 3),
    t: (x) => (0.3 * (x - tchad.boite[0])) / (tchad.boite[2] - tchad.boite[0]),
  });
  P.texte(TX, TY, "Tchad", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Le Tchad respire, à peine plus large que son voisin ; la mer lointaine clapote.
const [CX, CY] = centre(TCHAD);
export const vie: Vie = (p, _i, t) => {
  if (p.e === 2) {
    const s = 0.018 * Math.sin(t * 1.5);
    return [(p.x - CX) * s, (p.y - CY) * s, 1, 1];
  }
  if (p.e === 0) return [0, 0.9 * Math.sin(t * 1.4 - p.x * 0.05), 1, 1];
  return [0, 0, 1, 1];
};
