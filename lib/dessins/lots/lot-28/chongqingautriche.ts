/* 02e7773a-2d0f-4915-927e-cc26123fd0f3 — Quelle municipalité chinoise, directement rattachée au gouvernement central et couvrant un territoire comparable à celui de l'Autriche, est souvent présentée à tort comme la « plus grande ville du monde » avec près de 32 millions d'habitants ? → Chongqing. L'Autriche et la municipalité de Chongqing à la même échelle, grandes comme l'une l'autre ; trente-deux points, un par million d'habitants : vingt-deux semés dans les campagnes, et au carillon les dix du cœur urbain, serrés dans un coin du territoire. */
import { aLaDemande, boite, dansPoly, distBord, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chongqingautriche";

type LonLat = [number, number];
// Les contours, de mémoire, en (longitude, latitude).
const AUTRICHE: LonLat[] = [
  [9.56, 47.47], [9.73, 47.53], [9.95, 47.54], [10.1, 47.37], [10.2, 47.27], [10.45, 47.55], [10.9, 47.52], [10.98, 47.4],
  [11.25, 47.42], [11.6, 47.58], [12.0, 47.62], [12.2, 47.7], [12.45, 47.68], [12.75, 47.68], [12.8, 47.5], [13.05, 47.47],
  [13.05, 47.75], [12.95, 47.8], [12.88, 47.95], [12.75, 48.1], [13.0, 48.25], [13.45, 48.55], [13.8, 48.75], [14.3, 48.57],
  [14.7, 48.58], [14.95, 48.75], [15.0, 49.0], [15.35, 48.98], [15.9, 48.85], [16.5, 48.8], [16.94, 48.62], [16.85, 48.4],
  [17.05, 48.15], [17.16, 48.0], [17.07, 47.73], [16.75, 47.68], [16.48, 47.55], [16.45, 47.4], [16.48, 47.15], [16.1, 46.87],
  [15.99, 46.68], [15.65, 46.71], [15.0, 46.62], [14.55, 46.42], [13.72, 46.52], [13.0, 46.6], [12.45, 46.68], [12.2, 46.85],
  [12.15, 47.05], [11.8, 46.97], [11.5, 47.0], [11.1, 46.92], [10.75, 46.8], [10.47, 46.85], [10.4, 46.98], [10.15, 46.85],
  [9.88, 46.93], [9.6, 47.05], [9.53, 47.27],
];
// La municipalité de Chongqing : allongée du sud-ouest au nord-est, avec son bras de Chengkou et Wushan, et son lobe du sud-est.
const CHONGQING: LonLat[] = [
  [105.29, 29.6], [105.45, 29.95], [105.6, 30.25], [105.9, 30.42], [106.25, 30.25], [106.45, 30.45], [106.6, 30.2], [106.95, 30.05],
  [107.25, 30.45], [107.55, 30.85], [107.95, 30.95], [108.25, 31.5], [108.4, 31.95], [108.6, 32.2], [108.9, 32.0], [109.3, 31.75],
  [109.65, 31.65], [110.1, 31.45], [110.19, 31.15], [109.9, 30.9], [109.55, 30.65], [109.2, 30.65], [108.6, 30.5], [108.4, 30.1],
  [108.55, 29.75], [108.85, 29.55], [109.2, 29.2], [109.25, 28.75], [109.15, 28.4], [108.8, 28.16], [108.55, 28.5], [108.3, 28.6],
  [107.9, 28.9], [107.6, 28.85], [107.4, 28.6], [107.0, 28.65], [106.75, 28.5], [106.4, 28.6], [106.25, 28.85], [106.0, 29.1],
  [105.75, 29.25], [105.4, 29.35],
];
// Le centre de Chongqing, au confluent du Yangzi et de la Jialing.
const CENTRE_VILLE: LonLat = [106.55, 29.56];
// Les superficies : 83 879 km² pour l'Autriche, 82 403 km² pour la municipalité.
const KM2_AUTRICHE = 83879, KM2_CHONGQING = 82403;

// Projection simple, en km : x suit la longitude × cos de la latitude moyenne, y suit −latitude.
const enKm = (pts: LonLat[], lat: number): [number, number][] => pts.map(([lo, la]) => [lo * 111.32 * Math.cos((lat * Math.PI) / 180), -la * 110.6]);
const aire = (q: [number, number][]) => {
  let a = 0;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) a += q[j][0] * q[i][1] - q[i][0] * q[j][1];
  return Math.abs(a) / 2;
};
// Un contour de mémoire n'a pas la bonne aire : chacun est ramené à la sienne, à la même échelle (px par km).
const ECHELLE = 0.31;
function placer(pts: LonLat[], lat: number, km2: number, cx: number, cy: number, extra: LonLat[] = []) {
  const q = enKm(pts, lat);
  const k = ECHELLE * Math.sqrt(km2 / aire(q));
  const [x0, y0, x1, y1] = boite(q, 0);
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const f = (p: [number, number]): [number, number] => [cx + (p[0] - mx) * k, cy + (p[1] - my) * k];
  return { contour: q.map(f), extra: enKm(extra, lat).map(f) };
}
const A = placer(AUTRICHE, 47.6, KM2_AUTRICHE, 108, 76).contour;
const C = placer(CHONGQING, 30.2, KM2_CHONGQING, 258, 128, [CENTRE_VILLE]);
const CQ = C.contour, [CX, CY] = C.extra[0];
// Le rapport des aires dessinées suit celui des superficies : on le vérifie ici.
const RAPPORT = aire(A) / aire(CQ);
if (Math.abs(RAPPORT / (KM2_AUTRICHE / KM2_CHONGQING) - 1) > 0.01) throw new Error(`chongqingautriche : rapport des aires ${RAPPORT}`);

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
const MA = aLaDemande(() => raster([A], [0, 0, 360, 240])), MC = aLaDemande(() => raster([CQ], [0, 0, 360, 240]));

// Les dix millions du cœur urbain, serrés en tournesol autour du centre.
const COEUR: [number, number][] = Array.from({ length: 10 }, (_, k): [number, number] => {
  const r = 3.9 * Math.sqrt(k + 0.5), a = k * 2.39996;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
});
// Les vingt-deux millions des campagnes, répartis sans hasard dans le reste du territoire : la suite de Halton (bases 2 et 3).
const halton = (k: number, b: number) => {
  let f = 1, r = 0;
  for (let i = k; i > 0; i = Math.floor(i / b)) {
    f /= b;
    r += f * (i % b);
  }
  return r;
};
const CAMPAGNES: [number, number][] = (() => {
  const [x0, y0, x1, y1] = boite(CQ, 0);
  const pts: [number, number][] = [];
  for (let k = 1; pts.length < 22 && k < 5000; k++) {
    const x = x0 + halton(k, 2) * (x1 - x0), y = y0 + halton(k, 3) * (y1 - y0);
    if (dansPoly(x, y, CQ) && distBord(x, y, CQ) > 4 && Math.hypot(x - CX, y - CY) > 20 && pts.every(([u, v]) => Math.hypot(u - x, v - y) > 12)) pts.push([x, y]);
  }
  return pts;
})();
if (CAMPAGNES.length + COEUR.length !== 32) throw new Error(`chongqingautriche : ${CAMPAGNES.length + COEUR.length} habitants au lieu de 32`);

export const dessin: Dessin = (P) => {
  // L'Autriche, pour l'échelle.
  P.etape("souffle");
  P.trace(A, { ferme: true, pas: 1.5, r: 0.75, c: "gris", t0: 0, t1: 0.3 });
  P.semer((x, y) => MA().dans(x, y) && MA().bord(x, y) > 1.4, boite(A), { d: 1.7, r: 0.6, c: "pale", proba: (x, y) => 0.3 + 0.7 * Math.exp(-MA().bord(x, y) / 2) });
  P.texte(108, 138, "Autriche", { police: "sans", gras: true, taille: 14, c: "gris" });
  // Chongqing, aussi grande.
  P.etape("souffle");
  P.trace(CQ, { ferme: true, pas: 1.4, r: 0.8, c: "encre", t0: 0, t1: 0.3 });
  P.semer((x, y) => MC().dans(x, y) && MC().bord(x, y) > 1.4, boite(CQ), { d: 1.7, r: 0.6, c: "gris", proba: (x, y) => 0.12 + 0.6 * Math.exp(-MC().bord(x, y) / 2) });
  // Vingt-deux millions dans les campagnes.
  P.etape("tic");
  CAMPAGNES.forEach(([x, y], k) => P.bille(x, y, 3, "vert", (0.4 * k) / 22));
  // Dix millions dans le cœur urbain.
  P.etape("carillon");
  COEUR.forEach(([x, y], k) => P.bille(x, y, 2.8, "rose", 0.02 * k));
  P.texte(258, 210, "Chongqing", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Le cœur urbain respire ; les campagnes s'allument tour à tour.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", vies.respire(CX, CY, { ampl: 0.08, v: 2.2 })],
  [(p) => p.c === "vert", vies.tour(CAMPAGNES, { v: 3, ampl: 1.4 })],
);
