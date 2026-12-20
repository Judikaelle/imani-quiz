/* 88f27a9d-0248-4c9e-97c1-1aa0749bd687 — Hanoï est la capitale de quel pays ? → Vietnam. La silhouette étirée du Vietnam ; le fleuve Rouge descend vers son delta, Hô Chi Minh-Ville se pose tout au sud, et Hanoï, au bord du fleuve, en haut, s'allume au carillon. */
import { aLaDemande, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "vietnamhanoi";

// Projection simple : x suit la longitude × cos 16°, y suit −latitude ; 14,2 unités par degré de latitude.
const K = 14.2, COS = Math.cos((16 * Math.PI) / 180);
const pr = (lat: number, lon: number): [number, number] => [150 + (lon - 105.8) * K * COS, 14 + (23.5 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(([lat, lon]) => pr(lat, lon));

// Le Vietnam, de mémoire, en (latitude, longitude) : du nord, vers l'est par la frontière chinoise, puis la côte jusqu'à Cà Mau,
// le golfe de Thaïlande, et les frontières du Cambodge et du Laos pour remonter.
const VIETNAM = carte([
  [23.39, 105.32], [23.1, 105.9], [22.9, 106.15], [22.67, 106.6], [22.35, 106.7], [21.95, 106.85], [21.7, 107.4], [21.52, 107.97],
  [21.1, 107.4], [20.95, 107.05], [20.8, 106.75], [20.25, 106.55], [19.95, 106.1], [19.75, 105.85], [19.2, 105.75], [18.75, 105.75],
  [18.3, 106.05], [17.95, 106.45], [17.45, 106.65], [17.0, 107.1], [16.55, 107.6], [16.1, 108.2], [15.4, 108.75], [14.8, 108.95],
  [13.8, 109.25], [13.1, 109.3], [12.9, 109.45], [12.25, 109.2], [11.75, 109.2], [11.35, 109.0], [10.95, 108.3], [10.6, 107.6],
  [10.35, 107.1], [10.15, 106.8], [9.7, 106.55], [9.25, 105.85], [8.8, 105.15], [8.6, 104.75], [9.3, 104.8], [10.0, 105.05],
  [10.4, 104.48], [10.7, 105.05], [10.95, 105.6], [11.0, 106.05], [11.5, 106.0], [11.9, 106.5], [12.3, 107.5], [13.0, 107.55],
  [13.8, 107.5], [14.7, 107.55], [15.3, 107.4], [15.9, 107.3], [16.4, 106.8], [16.6, 106.55], [17.2, 106.3], [17.8, 105.7],
  [18.2, 105.35], [18.7, 105.1], [19.2, 104.5], [19.6, 104.05], [20.2, 104.5], [20.5, 104.4], [20.75, 103.75], [20.9, 103.2],
  [21.4, 102.9], [21.85, 102.8], [22.4, 102.15], [22.75, 102.6], [22.5, 103.95], [22.8, 104.4], [22.85, 104.85], [23.2, 105.0],
]);
// Le fleuve Rouge : de Lào Cai à Hanoï, puis à la mer.
const FLEUVE = carte([[22.75, 103.7], [22.5, 103.96], [22.1, 104.4], [21.7, 104.87], [21.3, 105.43], [21.15, 105.5], [21.05, 105.86], [20.65, 106.05], [20.42, 106.17], [20.25, 106.56]]);
const HANOI = pr(21.03, 105.85), HCM = pr(10.78, 106.7);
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
const PAYS = aLaDemande(() => raster([VIETNAM], [80, 10, 230, 232]));

export const dessin: Dessin = (P) => {
  // Le décor : la mer de Chine, quelques lignes d'eau au large.
  for (const [lat, lon] of [[18.8, 107.6], [15.8, 110.3], [12.6, 111.0], [9.6, 108.8]] as [number, number][]) {
    const [x, y] = pr(lat, lon);
    for (let k = -4; k <= 4; k++) P.point(x + k * 2.6, y + 1.2 * Math.sin(k * 0.9), 0.55, "bleu");
  }
  // Le pays, étiré du nord au sud.
  P.etape("souffle");
  P.semer(PAYS().dans, [80, 10, 230, 232], {
    d: 1.5,
    r: (x, y) => (PAYS().bord(x, y) < 1.5 ? 0.78 : 0.6),
    c: (x, y) => (PAYS().bord(x, y) < 1.5 ? "encre" : "gris"),
    proba: (x, y) => (PAYS().bord(x, y) < 1.5 ? 1 : 0.2 + 0.5 * Math.exp(-PAYS().bord(x, y) / 2.5)),
    t: (_x, y) => (0.4 * (y - 14)) / 212,
  });
  // Le fleuve Rouge descend vers son delta.
  P.etape("goutte");
  P.trace(FLEUVE, { pas: 1, r: 1, c: "bleu", t0: 0, t1: 0.35 });
  // Hô Chi Minh-Ville, l'ancienne Saïgon, tout au sud.
  P.etape("goutte");
  P.bille(HCM[0], HCM[1], 4.5, "gris", 0);
  P.texte(HCM[0] + 14, HCM[1] + 10, "Hô Chi Minh-Ville", { aligne: "left", police: "sans", gras: true, taille: 12, c: "gris" });
  // Hanoï, au bord du fleuve Rouge : la capitale.
  P.etape("carillon");
  P.bille(HANOI[0], HANOI[1], 5.5, "rose", 0);
  P.texte(HANOI[0] + 26, HANOI[1] + 14, "Hanoï", { aligne: "left", police: "sans", gras: true, taille: 18, c: "rose" });
};

// Hanoï bat doucement ; l'eau du fleuve Rouge descend vers la mer.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", vies.respire(HANOI[0], HANOI[1], { ampl: 0.12, v: 2.4 })],
  [(p) => p.e === 2, vies.vague({ v: 40, ampl: 0.7, large: 60, long: 120 })],
);
