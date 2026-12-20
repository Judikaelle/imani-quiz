/* e369e23f-1352-4a7e-a8d4-1416d943b42f — Quel fleuve d'Asie du Sud-Est, long de plus de 4 000 km, traverse ou borde successivement la Chine, la Birmanie, le Laos, la Thaïlande, le Cambodge et le Vietnam ? → Le Mékong. Le fleuve descend du plateau tibétain jusqu'à son delta, puis ses six pays s'allument un à un : un point plein sur le fleuve pour les quatre qu'il traverse, un anneau sur la rive pour la Birmanie et la Thaïlande, qu'il ne fait que longer. */
import { aLaDemande, distSeg, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mekongsixpays";

// Projection simple : x suit la longitude × cos 21°, y suit −latitude ; 8,4 unités par degré de latitude.
const K = 8.4, COS = Math.cos((21 * Math.PI) / 180);
const pr = (lat: number, lon: number): [number, number] => [150 + (lon - 100) * K * COS, 14 + (34 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(([lat, lon]) => pr(lat, lon));

// Le Mékong, de mémoire, en (latitude, longitude) : de sa source au Qinghai jusqu'à la mer.
const FLEUVE = carte([
  [33.6, 94.6], [33.0, 95.5], [32.2, 96.4], [31.1, 97.2], [30.0, 98.4], [29.0, 98.65], [28.0, 98.9], [27.0, 99.2], [26.0, 99.15],
  [25.3, 99.4], [24.6, 100.1], [23.6, 100.2], [22.6, 100.4], [22.0, 100.8], [21.5, 101.1], [21.15, 101.15],
  // La frontière entre la Birmanie et le Laos, jusqu'au Triangle d'or, puis un peu de Thaïlande.
  [20.75, 100.6], [20.35, 100.08], [20.27, 100.4],
  // Le Laos : Luang Prabang.
  [20.1, 100.55], [19.85, 101.1], [19.9, 101.6], [19.89, 102.13], [19.3, 102.05], [18.6, 101.75], [18.05, 101.45],
  // La frontière entre le Laos et la Thaïlande : Vientiane, Nakhon Phanom, jusqu'à Khong Chiam.
  [17.9, 101.67], [18.15, 102.15], [17.97, 102.6], [17.85, 102.8], [18.25, 103.3], [18.4, 103.7], [17.9, 104.2], [17.4, 104.78],
  [16.55, 104.73], [16.0, 105.2], [15.32, 105.5],
  // Le Laos du Sud, le Cambodge, le Vietnam.
  [15.12, 105.8], [14.5, 105.9], [13.95, 105.95], [13.5, 105.97], [12.5, 106.02], [12.0, 105.46], [11.56, 104.93], [11.25, 105.28],
  [10.85, 105.2], [10.55, 105.45], [10.25, 105.95], [10.05, 106.4], [9.85, 106.6],
]);
// Le Bassac, l'autre bras du delta, depuis Phnom Penh.
const BASSAC = carte([[11.56, 104.93], [10.7, 105.12], [10.03, 105.78], [9.55, 106.25]]);

// Les côtes, en décor : du golfe du Tonkin à la péninsule thaïe, et la mer d'Andaman.
const COTE_EST = carte([
  [22.6, 114.3], [21.8, 113.0], [21.4, 111.5], [20.9, 110.6], [20.25, 110.2], [21.0, 110.1], [21.7, 109.9], [21.45, 109.1], [21.75, 108.6], [21.55, 108.0], [21.1, 107.4], [20.95, 107.05], [20.8, 106.75], [20.25, 106.55],
  [19.95, 106.1], [19.75, 105.85], [19.2, 105.75], [18.75, 105.75], [18.3, 106.05], [17.95, 106.45], [17.45, 106.65], [17.0, 107.1],
  [16.55, 107.6], [16.1, 108.2], [15.4, 108.75], [14.8, 108.95], [13.8, 109.25], [13.1, 109.3], [12.9, 109.45], [12.25, 109.2],
  [11.75, 109.2], [11.35, 109.0], [10.95, 108.3], [10.6, 107.6], [10.35, 107.1], [10.15, 106.8], [9.7, 106.55], [9.25, 105.85],
  [8.8, 105.15], [8.6, 104.75], [9.3, 104.8], [10.0, 105.05], [10.4, 104.48], [10.6, 104.2], [10.6, 103.6], [11.0, 103.1],
  [11.6, 103.0], [12.2, 102.5], [12.6, 102.0], [12.7, 101.3], [12.95, 100.9], [13.45, 100.95], [13.5, 100.55], [13.4, 100.1],
  [13.0, 100.0], [12.5, 99.95], [11.8, 99.8], [11.2, 99.55], [10.5, 99.2], [9.9, 99.15], [9.2, 99.25], [8.9, 99.6],
]);
const COTE_OUEST = carte([
  [22.8, 91.0], [22.0, 91.8], [21.0, 92.3], [20.15, 92.9], [19.45, 93.6], [18.5, 94.3], [17.3, 94.5], [16.05, 94.2], [15.85, 94.8], [15.75, 95.4], [16.2, 96.2], [16.6, 96.9], [17.0, 97.1], [16.5, 97.6],
  [15.2, 97.8], [14.1, 98.15], [12.5, 98.6], [11.5, 98.75], [10.0, 98.5], [9.0, 98.25],
]);


/**
 * Un masque raster de polygones, au demi-pixel, rempli une fois par lignes de balayage (une île dans une mer s'y retranche), et la distance de chaque case
 * au bord le plus proche (transformée de chanfrein) : semer ne lit plus que deux tableaux.
 */
function raster(polys: [number, number][][], [x0, y0, x1, y1]: [number, number, number, number]) {
  const R = 2, w = (x1 - x0) * R, h = (y1 - y0) * R;
  const zone = new Uint8Array(w * h);
  for (const pts of polys)
    for (let j = 0; j < h; j++) {
      const y = y0 + (j + 0.5) / R;
      const coupes: number[] = [];
      for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
        const [xi, yi] = pts[i], [xk, yk] = pts[k];
        if (yi > y !== yk > y) coupes.push(xi + ((y - yi) * (xk - xi)) / (yk - yi));
      }
      coupes.sort((a, b) => a - b);
      for (let c = 0; c + 1 < coupes.length; c += 2) {
        const a = Math.max(0, Math.ceil((coupes[c] - x0) * R - 0.5)), b = Math.min(w - 1, Math.floor((coupes[c + 1] - x0) * R - 0.5));
        for (let i = a; i <= b; i++) zone[j * w + i] ^= 1;
      }
    }
  const bord = new Float32Array(w * h).fill(1e9);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const z = zone[j * w + i];
      if ((i > 0 && zone[j * w + i - 1] !== z) || (i < w - 1 && zone[j * w + i + 1] !== z) || (j > 0 && zone[(j - 1) * w + i] !== z) || (j < h - 1 && zone[(j + 1) * w + i] !== z)) bord[j * w + i] = 0.5;
    }
  const D = Math.SQRT2;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let v = bord[j * w + i];
      if (i > 0) v = Math.min(v, bord[j * w + i - 1] + 1);
      if (j > 0) {
        v = Math.min(v, bord[(j - 1) * w + i] + 1);
        if (i > 0) v = Math.min(v, bord[(j - 1) * w + i - 1] + D);
        if (i < w - 1) v = Math.min(v, bord[(j - 1) * w + i + 1] + D);
      }
      bord[j * w + i] = v;
    }
  for (let j = h - 1; j >= 0; j--)
    for (let i = w - 1; i >= 0; i--) {
      let v = bord[j * w + i];
      if (i < w - 1) v = Math.min(v, bord[j * w + i + 1] + 1);
      if (j < h - 1) {
        v = Math.min(v, bord[(j + 1) * w + i] + 1);
        if (i < w - 1) v = Math.min(v, bord[(j + 1) * w + i + 1] + D);
        if (i > 0) v = Math.min(v, bord[(j + 1) * w + i - 1] + D);
      }
      bord[j * w + i] = v;
    }
  const cellule = (x: number, y: number) => {
    const i = Math.floor((x - x0) * R), j = Math.floor((y - y0) * R);
    return i >= 0 && j >= 0 && i < w && j < h ? j * w + i : -1;
  };
  return {
    dans: (x: number, y: number) => {
      const c = cellule(x, y);
      return c >= 0 && zone[c] === 1;
    },
    bord: (x: number, y: number) => {
      const c = cellule(x, y);
      return c >= 0 ? bord[c] / R : 0;
    },
  };
}

// Les deux mers, fermées par les bords de la toile ; la terre est tout le reste.
const MER_EST: [number, number][] = [...COTE_EST, [COTE_EST[COTE_EST.length - 1][0], 240], [360, 240], [360, COTE_EST[0][1]]];
const MER_OUEST: [number, number][] = [...COTE_OUEST, [COTE_OUEST[COTE_OUEST.length - 1][0], 240], [0, 240], [0, COTE_OUEST[0][1]]];
// Hainan, dans la mer de Chine.
const HAINAN = carte([[20.05, 110.3], [19.95, 110.95], [19.3, 110.6], [18.6, 110.25], [18.2, 109.5], [18.5, 108.7], [19.3, 108.65], [19.9, 109.3]]);
const MERS = aLaDemande(() => raster([MER_EST, MER_OUEST, HAINAN], [0, 0, 360, 240]));
// La terre s'efface vers les bords : seule la région utile se dessine.
const lisse = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const fondu = (x: number, y: number) => lisse(40, 78, x) * lisse(320, 270, x) * lisse(4, 16, y);

// Les six pays, dans l'ordre de la question. Les quatre qu'il traverse : un point sur le fleuve.
// Les deux qu'il longe : un anneau sur leur rive, à côté de la frontière qu'il trace.
const PAYS: { lieu: [number, number]; longe: boolean }[] = [
  { lieu: pr(27.5, 99.05), longe: false }, // Chine (Yunnan)
  { lieu: pr(21.2, 99.6), longe: true }, // Birmanie (près de Kengtung), à l'ouest de la frontière avec le Laos
  { lieu: pr(19.89, 102.13), longe: false }, // Laos (Luang Prabang)
  { lieu: pr(17.0, 103.5), longe: true }, // Thaïlande (l'Isan), au sud de la frontière avec le Laos
  { lieu: pr(12.5, 106.02), longe: false }, // Cambodge (Kratie)
  { lieu: pr(10.25, 105.95), longe: false }, // Vietnam (le delta)
];
if (PAYS.length !== 6) throw new Error("mekongsixpays : il faut six pays");
const CENTRES = PAYS.map((p) => p.lieu);

// La longueur parcourue jusqu'à chaque sommet du fleuve : la révélation et la vague descendent le courant.
const CUM = FLEUVE.reduce<number[]>((a, p, k) => (k === 0 ? [0] : [...a, a[k - 1] + Math.hypot(p[0] - FLEUVE[k - 1][0], p[1] - FLEUVE[k - 1][1])]), []);
const LONG = CUM[CUM.length - 1];
const presDuFleuve = (x: number, y: number) => [FLEUVE, BASSAC].some((l) => l.some((a, k) => k > 0 && distSeg(x, y, l[k - 1], a) < 2.6));
const abscisse = (x: number, y: number) => {
  let m = Infinity, s = 0;
  for (let k = 1; k < FLEUVE.length; k++) {
    const [ax, ay] = FLEUVE[k - 1], [bx, by] = FLEUVE[k];
    const L = CUM[k] - CUM[k - 1] || 1;
    const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (L * L)));
    const d = (ax + u * (bx - ax) - x) ** 2 + (ay + u * (by - ay) - y) ** 2;
    if (d < m) [m, s] = [d, CUM[k - 1] + u * L];
  }
  return s;
};

export const dessin: Dessin = (P) => {
  // Le décor : la terre, serrée le long des côtes, clairsemée dedans, et rien sur le fleuve.
  P.semer((x, y) => !MERS().dans(x, y), [40, 4, 320, 240], {
    d: 2.1,
    r: (x, y) => (MERS().bord(x, y) < 1.6 ? 0.7 : 0.6),
    c: (x, y) => (MERS().bord(x, y) < 1.6 ? "gris" : "pale"),
    proba: (x, y) => (MERS().bord(x, y) < 1.6 ? 1 : 0.1 + 0.5 * Math.exp(-MERS().bord(x, y) / 4)) * fondu(x, y) * (presDuFleuve(x, y) ? 0 : 1),
  });
  // Le fleuve, de la source à la mer.
  P.etape("souffle");
  P.trace(FLEUVE, { pas: 1, r: 1.1, c: "bleu", t0: 0, t1: 0.45 });
  P.trace(BASSAC, { pas: 1, r: 0.95, c: "bleu", t0: 0.4, t1: 0.45 });
  const [sx, sy] = FLEUVE[0];
  P.texte(sx - 7, sy + 4, "Tibet", { aligne: "right", police: "sans", gras: true, taille: 13, c: "gris" });
  // Ses six pays, un à un.
  PAYS.forEach(({ lieu: [x, y], longe }, k) => {
    const fin = k === PAYS.length - 1;
    P.etape(fin ? "carillon" : "tic");
    if (longe) P.cercle(x, y, 5.2, { pas: 1.1, r: 0.9, c: "encre" });
    else P.bille(x, y, 5.2, "encre", 0);
  });
  P.texte(222, 196, "Mékong", { aligne: "left", police: "sans", gras: true, taille: 18, c: "rose" });
};

// Le courant descend le fleuve ; les six pays s'allument tour à tour.
export const vie: Vie = vies.selon(
  [
    (p) => p.e === 1,
    (p, _i, t) => {
      const u = abscisse(p.x, p.y) - ((t * 70) % (LONG + 80)) + 40;
      return [0, 0, 1 + 0.7 * Math.exp(-(u * u) / 200), 1];
    },
  ],
  [(p) => p.e > 1, vies.tour(CENTRES, { v: 1.6, ampl: 1.4 })],
);
