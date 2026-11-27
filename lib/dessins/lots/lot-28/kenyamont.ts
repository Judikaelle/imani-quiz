/* 570012c7-2c7b-4ac6-a3e9-8596643354e0 — Quel est le deuxième plus haut sommet d'Afrique, qui culmine à 5 199 mètres ? → Le mont Kenya. Le Kenya et la ligne de l'équateur ; juste au sud de la frontière, le Kilimandjaro, plus haut ; au carillon, le mont Kenya, ses glaciers au sommet, posé contre l'équateur. Les deux pics sont à l'échelle l'un de l'autre (5 895 et 5 199 m), leur sommet sur leur position. */
import { aplat, dansPoly, distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "kenyamont";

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

// Projection simple : à l'équateur, x suit la longitude, y suit −latitude ; 21 unités par degré.
const K = 21;
const pr = (lon: number, lat: number): [number, number] => [88 + (lon - 33.9) * K, 12 + (5.1 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(([lon, lat]) => pr(lon, lat));

// Le Kenya, de mémoire (longitude, latitude) : la côte de Vanga à la Somalie, la frontière somalienne,
// l'Éthiopie, le triangle d'Ilemi, l'Ouganda par le mont Elgon, le lac Victoria, la Tanzanie et son
// crochet autour du Kilimandjaro.
const KENYA = carte([
  [39.2, -4.68], [39.67, -4.05], [40.12, -3.22], [40.2, -2.8], [40.5, -2.55], [40.9, -2.27], [41.56, -1.66], [41.0, -0.87], [41.0, 2.8], [41.9, 3.98],
  [40.8, 4.2], [39.85, 3.85], [39.05, 3.52], [38.5, 3.6], [37.9, 4.0], [36.85, 4.45], [36.0, 4.45], [35.9, 4.62], [35.3, 5.0], [34.4, 4.6],
  [34.0, 4.2], [34.4, 3.6], [34.9, 2.5], [35.0, 1.9], [34.55, 1.13], [34.1, 0.6], [34.1, 0.47], [33.95, 0.1], [33.9, -1.0], [37.6, -2.95],
  [37.67, -3.3], [37.75, -3.6],
]);
const COTE = carte([[38.8, -5.3], [39.2, -4.68], [39.67, -4.05], [40.12, -3.22], [40.2, -2.8], [40.5, -2.55], [40.9, -2.27], [41.56, -1.66], [42.2, -0.9], [43.0, 0.2]]);

// Les deux pics, sommet sur leur position, hauteurs à l'échelle l'un de l'autre : 5 199 m pour 5 895.
const H_KILI = 40, H_KENYA = (H_KILI * 5199) / 5895;
const [KIX, KIY] = pr(37.35, -3.07);
const [KEX, KEY] = pr(37.31, -0.15);
const cone = (x: number, y: number, h: number): [number, number][] => [[x, y], [x + 0.62 * h, y + h], [x - 0.62 * h, y + h]];
const KILI = cone(KIX, KIY, H_KILI), MONT = cone(KEX, KEY, H_KENYA);
const Y_EQ = pr(0, 0)[1];

export const dessin: Dessin = (P) => {
  const ke = champ(KENYA);
  // Le décor : l'océan Indien le long de la côte, et l'équateur.
  P.semer((x, y) => !ke.dedans(x, y) && distBord(x, y, COTE) < 14 && x > COTE[0][0] - 2 && dansPoly(x, y, [...COTE, [350, 0], [350, 240]]), [150, 0, 350, 240], {
    d: 2.2,
    r: 0.55,
    c: "bleu",
    proba: (x, y) => Math.exp(-distBord(x, y, COTE) / 8),
  });
  for (let x = 40; x <= 330; x += 6) P.ligne(x, Y_EQ, x + 2.4, Y_EQ, { pas: 1.2, r: 0.6, c: "gris" });
  P.texte(30, Y_EQ + 4, "0°", { police: "sans", gras: true, taille: 13, c: "gris" });
  // Le Kenya.
  P.etape("souffle");
  P.trace(KENYA, { ferme: true, pas: 1.5, r: 0.8, c: "vert", t0: 0, t1: 0.3 });
  P.semer((x, y) => ke.dedans(x, y) && !dansPoly(x, y, MONT) && distBord(x, y, MONT) > 1.5, ke.boite, {
    d: 2,
    r: 0.65,
    c: "vert",
    proba: (x, y) => 0.18 + 0.82 * Math.exp(-ke.bord(x, y) / 3),
    t: (_x, y) => (0.3 * (ke.boite[3] - y)) / (ke.boite[3] - ke.boite[1]),
  });
  P.texte(...pr(37.6, 2.4), "Kenya", { police: "sans", gras: true, taille: 17, c: "encre" });
  // Le Kilimandjaro, juste de l'autre côté de la frontière : le seul plus haut.
  P.etape("goutte");
  aplat(P, KILI, "gris", { d: 1.4, r: 0.65, fond: 0.25, bord: 2.5 });
  // Le mont Kenya, contre l'équateur, et ses glaciers au sommet.
  P.etape("carillon");
  const glacier = (_x: number, y: number) => y < KEY + 0.32 * H_KENYA;
  aplat(P, MONT, (x, y) => (glacier(x, y) ? "bleu" : "rose"), { d: 1.1, r: 0.7, fond: 0.4, bord: 2.5 });
  P.texte(KEX + 26, KEY + 26, "5 199 m", { aligne: "left", police: "sans", gras: true, taille: 16, c: "rose" });
};

// Les glaciers scintillent au soleil de l'équateur ; une lueur suit la ligne.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 3 && p.c === "bleu") return [0, 0, 1 + 0.5 * Math.max(0, Math.sin(t * 2.4 - p.x * 0.35)), 1];
  if (p.e === 0 && p.c === "gris") {
    const u = p.x - (((t * 70) % 380) - 20);
    return [0, 0, 1 + 0.8 * Math.exp(-(u * u) / 200), 1];
  }
  return [0, 0, 1, 1];
};
