/* 170ec7b3-9666-4793-b551-0942b0d4e173 — Quel pays d'Amérique du Sud est le seul au monde à être traversé à la fois par l'équateur et par un tropique (le tropique du Capricorne) ? → Le Brésil. L'Amérique du Sud, l'équateur puis le tropique du Capricorne tirés en travers, et le Brésil qui apparaît, seul pays que coupent les deux lignes. */
import { vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geobresiltropiques";

// Projection simple : x ∝ longitude × cos 20°, y ∝ −latitude ; de 13° N à 56° S.
const K = 2.98, LAT0 = 13, LON0 = -81.6;
const xy = ([lat, lon]: [number, number]): [number, number] => [70 + (lon - LON0) * Math.cos((20 * Math.PI) / 180) * K, 16 + (LAT0 - lat) * K];
const geo = (pts: [number, number][]) => pts.map(xy);

// La côte du Brésil, de Chuí au cap Orange (latitude, longitude).
const COTE_BRESIL: [number, number][] = [
  [-33.75, -53.37], [-32.0, -52.1], [-30.5, -50.3], [-28.5, -48.8], [-27.6, -48.5], [-25.5, -48.5], [-23.95, -46.33],
  [-23.43, -45.07], [-23.0, -44.3], [-22.9, -43.2], [-22.9, -42.0], [-21.6, -41.0], [-20.3, -40.3], [-18.6, -39.7],
  [-16.4, -39.05], [-12.97, -38.5], [-10.9, -37.05], [-9.65, -35.7], [-8.05, -34.88], [-7.15, -34.79], [-5.48, -35.26],
  [-4.9, -37.0], [-3.72, -38.5], [-2.8, -40.5], [-2.53, -44.3], [-0.8, -47.0], [-0.2, -48.4], [0.03, -51.07],
  [1.7, -49.9], [2.9, -50.9], [4.4, -51.6],
];
// Sa frontière de terre, du cap Orange à Chuí : les Guyanes, le Venezuela, la Colombie,
// le Pérou, la Bolivie, le Paraguay, l'Argentine, l'Uruguay.
const FRONTIERE: [number, number][] = [
  [3.3, -52.4], [2.2, -52.9], [2.3, -54.6], [1.9, -56.0], [2.0, -57.0], [1.3, -58.8], [2.0, -59.8], [4.0, -59.6],
  [5.2, -60.7], [4.2, -61.8], [3.8, -62.8], [4.0, -64.5], [2.5, -64.0], [1.5, -64.5], [0.8, -66.0], [1.2, -66.85],
  [1.7, -69.0], [1.1, -69.8], [0.1, -70.0], [-1.2, -69.4], [-4.2, -69.95], [-5.2, -71.0], [-7.5, -73.9], [-9.4, -72.7],
  [-9.9, -71.3], [-10.95, -69.57], [-10.0, -66.8], [-9.8, -65.4], [-11.9, -65.0], [-13.5, -61.9], [-15.3, -60.2],
  [-16.3, -58.4], [-17.6, -57.7], [-19.0, -57.65], [-20.2, -58.1], [-22.1, -58.0], [-22.6, -55.7], [-24.0, -54.3],
  [-25.6, -54.6], [-25.6, -53.9], [-27.1, -53.7], [-28.2, -55.0], [-29.4, -56.4], [-30.2, -57.6], [-30.9, -55.5],
  [-31.9, -53.9], [-32.6, -53.3],
];
// Le reste du continent : de la Guajira, le long du Pacifique, le cap Horn, puis l'Atlantique jusqu'à Chuí ;
// et du cap Orange au Venezuela.
const OUEST: [number, number][] = [
  [12.46, -71.67], [11.25, -74.2], [10.9, -74.9], [10.4, -75.55], [9.4, -75.8], [8.6, -76.9], [8.0, -77.4], [7.2, -77.9],
  [5.5, -77.5], [3.9, -77.2], [2.6, -78.4], [1.8, -78.8], [1.0, -79.7], [0.0, -80.1], [-1.0, -80.8], [-2.2, -81.0],
  [-3.0, -80.2], [-3.6, -80.5], [-4.68, -81.33], [-5.8, -81.05], [-6.8, -79.9], [-8.1, -79.05], [-9.1, -78.6],
  [-12.05, -77.15], [-13.7, -76.25], [-15.35, -75.2], [-17.0, -72.0], [-18.48, -70.32], [-20.2, -70.15], [-23.65, -70.4],
  [-25.4, -70.5], [-29.95, -71.35], [-33.05, -71.6], [-36.8, -73.05], [-39.8, -73.25], [-41.8, -73.9], [-43.5, -74.2],
  [-46.5, -75.6], [-50.0, -75.4], [-52.5, -74.7], [-53.9, -72.0], [-55.0, -69.0], [-55.98, -67.27], [-54.8, -65.2],
  [-53.8, -67.7], [-52.33, -68.35], [-51.6, -69.2], [-50.0, -68.5], [-47.75, -65.9], [-45.9, -67.5], [-44.9, -65.6],
  [-42.5, -63.6], [-42.2, -64.5], [-41.0, -65.1], [-40.8, -62.9], [-38.8, -62.2], [-38.55, -58.74], [-38.0, -57.55],
  [-36.3, -56.75], [-35.5, -57.2], [-34.6, -58.4], [-34.4, -57.8], [-34.9, -56.2], [-34.97, -54.95],
];
const NORD: [number, number][] = [
  [4.9, -52.3], [5.85, -55.2], [6.8, -58.15], [8.6, -60.4], [9.8, -61.5], [10.6, -62.3], [10.7, -63.5], [10.45, -64.2],
  [10.1, -65.0], [10.6, -66.9], [10.5, -68.0], [11.4, -69.6], [12.0, -70.0], [11.6, -70.2], [11.0, -71.2], [11.8, -71.4],
];
const CONTINENT = geo([...OUEST, ...COTE_BRESIL, ...NORD]);
const BRESIL = geo([...COTE_BRESIL, ...FRONTIERE]);
const Y_EQ = xy([0, 0])[1], Y_TROP = xy([-23.44, 0])[1];

/**
 * Un masque raster du polygone, au pixel : `dedans` et la distance au bord se lisent
 * dans deux tableaux au lieu de parcourir les cent sommets à chaque essai du semis.
 * La distance est une distance de chanfrein (deux passes), à quelques pour cent de l'exacte.
 */
function masque(pts: [number, number][]) {
  const x0 = Math.floor(Math.min(...pts.map((p) => p[0]))) - 2, y0 = Math.floor(Math.min(...pts.map((p) => p[1]))) - 2;
  const w = Math.ceil(Math.max(...pts.map((p) => p[0]))) + 3 - x0, h = Math.ceil(Math.max(...pts.map((p) => p[1]))) + 3 - y0;
  const dans = new Uint8Array(w * h), dist = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    const yc = y0 + j + 0.5, xs: number[] = [];
    for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
      const [ax, ay] = pts[k], [bx, by] = pts[i];
      if (ay > yc !== by > yc) xs.push(ax + ((yc - ay) * (bx - ax)) / (by - ay));
    }
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2)
      for (let i = Math.max(0, Math.ceil(xs[q] - x0 - 0.5)); i < Math.min(w, xs[q + 1] - x0 - 0.5); i++) dans[j * w + i] = 1;
  }
  for (let n = 0; n < w * h; n++) dist[n] = dans[n] ? 1e9 : 0;
  const pas = (n: number, m: number, c: number) => { if (dist[m] + c < dist[n]) dist[n] = dist[m] + c; };
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const n = j * w + i;
      if (!dans[n]) continue;
      if (i > 0) pas(n, n - 1, 1);
      if (j > 0) { pas(n, n - w, 1); if (i > 0) pas(n, n - w - 1, 1.414); if (i < w - 1) pas(n, n - w + 1, 1.414); }
    }
  for (let j = h - 1; j >= 0; j--)
    for (let i = w - 1; i >= 0; i--) {
      const n = j * w + i;
      if (!dans[n]) continue;
      if (i < w - 1) pas(n, n + 1, 1);
      if (j < h - 1) { pas(n, n + w, 1); if (i < w - 1) pas(n, n + w + 1, 1.414); if (i > 0) pas(n, n + w - 1, 1.414); }
    }
  const rang = (x: number, y: number) => {
    const i = Math.floor(x - x0), j = Math.floor(y - y0);
    return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i;
  };
  return {
    boite: [x0, y0, x0 + w, y0 + h] as const,
    dedans: (x: number, y: number) => { const n = rang(x, y); return n >= 0 && dans[n] === 1; },
    bord: (x: number, y: number) => { const n = rang(x, y); return n < 0 ? 0 : Math.max(0, dist[n] - 0.5); },
  };
}

const ligne = (P: Parameters<Dessin>[0], y: number) => P.ligne(24, y, 336, y, { pas: 2.4, r: 0.9, c: "bleu", t0: 0, t1: 0.35 });

export const dessin: Dessin = (P) => {
  // Le décor : le continent.
  const continent = masque(CONTINENT), bresil = masque(BRESIL);
  P.semer(continent.dedans, [60, 10, 230, 232], {
    d: 1.5,
    r: (x, y) => (continent.bord(x, y) < 2 ? 0.7 : 0.55),
    c: "gris",
    proba: (x, y) => 0.1 + 0.9 * Math.exp(-continent.bord(x, y) / 1.6),
  });
  // L'équateur…
  P.etape("goutte");
  ligne(P, Y_EQ);
  P.texte(336, Y_EQ + 11, "équateur", { aligne: "right", police: "sans", gras: true, taille: 13, c: "bleu" });
  // … et le tropique du Capricorne.
  P.etape("goutte");
  ligne(P, Y_TROP);
  P.texte(336, Y_TROP + 11, "tropique du Capricorne", { aligne: "right", police: "sans", gras: true, taille: 13, c: "bleu" });
  // Un seul pays touche les deux : le Brésil.
  P.etape("carillon");
  P.semer(bresil.dedans, [100, 10, 230, 140], {
    d: 1.4,
    r: (x, y) => (bresil.bord(x, y) < 2.5 ? 0.85 : 0.65),
    c: "rose",
    proba: (x, y) => 0.2 + 0.8 * Math.exp(-bresil.bord(x, y) / 2.4),
    t: (_x, y) => (0.3 * (y - 10)) / 130,
  });
};

// Le Brésil bat doucement entre ses deux lignes ; une lueur court le long de chacune.
export const vie: Vie = vies.selon(
  [(p) => p.c === "bleu", vies.vague({ v: 110, ampl: 0.9, large: 120 })],
  [(p) => p.c === "rose", vies.respire(xy([-12, -52])[0], xy([-12, -52])[1], { ampl: 0.02, v: 2 })],
);
