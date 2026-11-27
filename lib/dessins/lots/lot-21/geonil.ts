/* 6dcb4aa8-fd03-4060-b210-10cfb51da37b — Quel fleuve traverse l'Égypte du sud au nord ? → Le Nil. La carte de l'Égypte : un désert, et un fil bleu qui monte du sud au nord jusqu'à la Méditerranée ; ses rives et son delta verdissent sur son passage. */
import { dansPoly, distBord, distSeg, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geonil";

// Projection simple : x suit la longitude × cos 27°, y suit −latitude ; 19 unités par degré de latitude.
const K = 19, COS = Math.cos((27 * Math.PI) / 180);
const pr = (lat: number, lon: number): [number, number] => [180 + (lon - 30.9) * K * COS, 123 - (lat - 26.8) * K];
const carte = (pts: [number, number][]) => pts.map(([lat, lon]) => pr(lat, lon));

// L'Égypte, de mémoire, en (latitude, longitude) : la côte, le Sinaï, la mer Rouge, le 22e parallèle et le 25e méridien.
const EGYPTE = carte([
  [31.57, 25.15], [31.35, 27.24], [30.83, 28.95], [31.2, 29.9], [31.32, 30.07], [31.45, 30.37], [31.6, 31], [31.52, 31.84],
  [31.27, 32.3], [31.1, 32.6], [31.13, 33.8], [31.3, 34.25], [29.49, 34.9], [28.97, 34.65], [28.5, 34.5], [27.73, 34.25],
  [28.24, 33.62], [29.05, 33.1], [29.6, 32.7], [29.97, 32.55], [29.6, 32.35], [29.1, 32.65], [28.35, 33.08], [27.6, 33.6],
  [27.25, 33.82], [26.73, 33.94], [26.1, 34.28], [25.07, 34.9], [23.95, 35.48], [23.9, 35.8], [23.4, 35.6], [22.6, 36.3],
  [22.2, 36.64], [22, 36.87], [22, 25], [30, 25],
]);
// Le Nil, du sud au nord : le lac Nasser jusqu'au barrage d'Assouan, la vallée, Le Caire.
const NIL = carte([
  [21.7, 31.15], [22, 31.38], [22.34, 31.62], [22.7, 32], [23, 32.4], [23.5, 32.7], [23.97, 32.88], [24.09, 32.9], [24.47, 32.93], [24.98, 32.87],
  [25.3, 32.55], [25.69, 32.64], [26.16, 32.72], [26.05, 32.25], [26.33, 31.9], [26.56, 31.7], [27.18, 31.18], [28.1, 30.75],
  [28.6, 30.85], [29.07, 31.1], [29.6, 31.25], [30.04, 31.24], [30.2, 31.13],
]);
const LAC = 7; // les sept premiers points : le lac Nasser, plus large
// Les deux branches du delta, de la pointe à la mer : Rosette et Damiette.
const ROSETTE = carte([[30.2, 31.13], [30.6, 30.8], [31, 30.6], [31.45, 30.37]]);
const DAMIETTE = carte([[30.2, 31.13], [30.5, 31.2], [30.8, 31.35], [31.1, 31.65], [31.52, 31.84]]);
// Le delta, en éventail.
const DELTA = carte([[30.15, 31.15], [30.9, 30.05], [31.2, 29.95], [31.45, 30.37], [31.6, 31], [31.52, 31.84], [31.2, 32.25], [30.7, 31.9]]);

// Les segments du fleuve et de ses deux branches, avec leur boîte : on saute ceux qui sont plus loin que le meilleur trouvé.
const SEGMENTS = [NIL, ROSETTE, DAMIETTE].flatMap((ligne) =>
  ligne.slice(1).map((b, k) => {
    const a = ligne[k];
    return { a, b, x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) };
  }),
);
const distAuNil = (x: number, y: number) => {
  let m = Infinity;
  for (const g of SEGMENTS) {
    const hors = Math.max(g.x0 - x, x - g.x1, g.y0 - y, y - g.y1, 0);
    if (hors < m) m = Math.min(m, distSeg(x, y, g.a, g.b));
  }
  return m;
};
/** Le dedans d'un polygone, en grille de demi-unités, rempli une fois par lignes de balayage : `dedans` n'a plus qu'à lire une case. */
function masque(pts: [number, number][]) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(360, Math.ceil(Math.max(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(240, Math.ceil(Math.max(...ys)));
  const R = 2, w = (x1 - x0) * R, h = (y1 - y0) * R;
  const grille = new Uint8Array(w * h);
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
      if (a <= b) grille.fill(1, j * w + a, j * w + b + 1);
    }
  }
  const dans = (x: number, y: number) => {
    const i = Math.floor((x - x0) * R), j = Math.floor((y - y0) * R);
    return i >= 0 && j >= 0 && i < w && j < h && grille[j * w + i] === 1;
  };
  return { dans, boite: [x0, y0, x1, y1] as [number, number, number, number] };
}

// Pour chaque ligne de la toile, l'étendue du fleuve à six unités près : un essai hors de cette étendue n'est pas une rive.
const ETENDUE = Array.from({ length: 241 }, () => [Infinity, -Infinity]);
for (const g of SEGMENTS)
  for (let u = 0; u <= 1; u += 0.02) {
    const [x, y] = [g.a[0] + (g.b[0] - g.a[0]) * u, g.a[1] + (g.b[1] - g.a[1]) * u];
    for (let j = Math.max(0, Math.floor(y) - 6); j <= Math.min(240, Math.ceil(y) + 6); j++) {
      ETENDUE[j][0] = Math.min(ETENDUE[j][0], x - 6);
      ETENDUE[j][1] = Math.max(ETENDUE[j][1], x + 6);
    }
  }
const BOITE_DELTA = [Math.min(...DELTA.map((p) => p[0])), Math.min(...DELTA.map((p) => p[1])), Math.max(...DELTA.map((p) => p[0])), Math.max(...DELTA.map((p) => p[1]))];
// Du sud au nord : l'instant d'un point suit sa hauteur sur la carte.
const [, Y_SUD] = pr(22, 31), [, Y_NORD] = pr(31.5, 31);
const auNord = (y: number) => Math.max(0, Math.min(1, (Y_SUD - y) / (Y_SUD - Y_NORD)));

export const dessin: Dessin = (P) => {
  // Le décor : la Méditerranée au nord, la mer Rouge le long de la côte est.
  for (let x = 96; x <= 262; x += 2.6) for (const dy of [0, 7]) P.point(x, pr(32.1, 29)[1] - dy + 1.2 * Math.sin(x * 0.18 + dy), 0.55, "bleu");
  const COTE_ROUGE = carte([[27.25, 33.82], [26.73, 33.94], [26.1, 34.28], [25.07, 34.9], [23.95, 35.48], [23.9, 35.8], [23.4, 35.6], [22.6, 36.3], [22.2, 36.64]]);
  P.trace(COTE_ROUGE.map(([x, y]): [number, number] => [x + 9, y]), { pas: 2.6, r: 0.55, c: "bleu" });
  // Le désert.
  P.etape("souffle");
  P.trace(EGYPTE, { ferme: true, pas: 1.6, r: 0.75, c: "orange", t0: 0, t1: 0.3 });
  const mEg = masque(EGYPTE);
  // Un aplat : serré au bord, clairsemé dedans.
  P.semer(mEg.dans, mEg.boite, { d: 2.2, r: 0.7, c: "jaune", proba: (x, y) => 0.16 + 0.84 * Math.exp(-distBord(x, y, EGYPTE) / 3) });
  // Le Nil monte du sud au nord, jusqu'à la mer.
  P.etape("souffle");
  NIL.forEach(([x, y], k) => {
    if (k === 0) return;
    const [a, b] = NIL[k - 1];
    const large = k < LAC ? 2.6 : 0;
    P.semer((px, py) => distSeg(px, py, [a, b], [x, y]) <= 1 + large, [Math.min(a, x) - 4, Math.min(b, y) - 4, Math.max(a, x) + 4, Math.max(b, y) + 4], {
      d: 1,
      r: 0.75,
      c: "bleu",
      t: (_px, py) => 0.45 * auNord(py),
    });
  });
  for (const branche of [ROSETTE, DAMIETTE]) P.trace(branche, { pas: 1.1, r: 0.75, c: "bleu", t0: 0.45, t1: 0.55 });
  // Ses rives verdissent, et le delta.
  P.etape("souffle");
  // La boîte du fleuve et du delta seulement ; la distance au Nil, une fois par essai.
  const tout = [...NIL, ...ROSETTE, ...DAMIETTE, ...DELTA];
  const zone: [number, number, number, number] = [Math.min(...tout.map((p) => p[0])) - 6, Math.min(...tout.map((p) => p[1])) - 6, Math.max(...tout.map((p) => p[0])) + 6, Math.max(...tout.map((p) => p[1])) + 6];
  const Y24 = pr(24, 31)[1];
  const rive = (x: number, y: number) => {
    const dansDelta = x >= BOITE_DELTA[0] && x <= BOITE_DELTA[2] && y >= BOITE_DELTA[1] && y <= BOITE_DELTA[3];
    const [lo, hi] = ETENDUE[Math.round(y)] ?? [Infinity, -Infinity];
    if (!dansDelta && (x < lo || x > hi)) return false;
    const q = distAuNil(x, y);
    if (q <= 1.6) return false;
    const bande = q > 2 && q < 5.5 && y > Y_NORD - 20 && y < Y24;
    return (bande || (dansDelta && dansPoly(x, y, DELTA))) && mEg.dans(x, y);
  };
  P.semer(rive, zone, {
    d: 1.5,
    r: 0.7,
    c: "vert",
    t: (_x, y) => 0.4 * auNord(y),
  });
  // Du sud au nord : la flèche, et le nom.
  P.etape("carillon");
  const [fx, fy0] = pr(23.6, 29.3), [, fy1] = pr(28.4, 29.3);
  P.ligne(fx, fy0, fx, fy1, { pas: 2.2, r: 1.1, c: "rose", t0: 0, t1: 0.3 });
  for (const s of [-1, 1]) P.ligne(fx, fy1, fx + s * 7, fy1 + 9, { pas: 2, r: 1.1, c: "rose", t0: 0.3, t1: 0.35 });
  P.texte(fx - 12, (fy0 + fy1) / 2, "le Nil", { aligne: "right", police: "sans", gras: true, taille: 18, c: "rose" });
};

// L'eau monte du sud au nord : une vague remonte le fleuve, et la flèche la suit.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 2 && !(p.e === 4 && p.c === "rose")) return [0, 0, 1, 1];
  const front = Y_SUD + 20 - ((t * 45) % (Y_SUD - Y_NORD + 60));
  const u = p.y - front;
  return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 120), 1];
};
