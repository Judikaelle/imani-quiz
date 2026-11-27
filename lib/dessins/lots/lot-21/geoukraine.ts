/* 914159cd-44bb-43e5-a1dc-09305c4c71bf — Avec environ 603 500 km², quel est le plus grand pays entièrement situé sur le continent européen, la Russie étant exclue car transcontinentale ? → Ukraine. L'Ukraine (Crimée comprise, comme le chiffre) et la France métropolitaine posées l'une sur l'autre, à la même échelle : la France ne la couvre pas, et ce qui dépasse s'allume. */
import { distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geoukraine";

type LatLon = [number, number];
// Les contours, de mémoire, en (latitude, longitude). L'Ukraine porte la Crimée : les 603 500 km² l'incluent.
const UKRAINE: LatLon[] = [
  [48.42, 22.15], [48.62, 22.35], [49.08, 22.56], [49.6, 22.68], [50, 23.2], [50.4, 23.95], [50.6, 24.1], [51.1, 23.65], [51.55, 23.62],
  [51.9, 24.4], [51.9, 25.5], [51.95, 26.5], [51.65, 27.6], [51.5, 28.6], [51.4, 29.5], [51.47, 30.55], [51.65, 30.65], [52.1, 31.78],
  [52.37, 33.2], [52.35, 34], [51.85, 34.4], [51.25, 35], [51.2, 35.4], [50.6, 35.6], [50.45, 36.1], [50.3, 36.9], [50.25, 37.6],
  [50.05, 38.2], [49.95, 38.7], [50, 39.5], [49.6, 40.1], [49.25, 40.2], [48.85, 39.8], [48.3, 39.95], [47.85, 39.75], [47.6, 38.85],
  [47.25, 38.25], [47.1, 38.15], [47.05, 37.55], [46.75, 36.8], [46.6, 36], [46.55, 35.3], [46.17, 34.82], [46.2, 34.2], [46.1, 33.75],
  [45.9, 34], [45.5, 34.6], [45.35, 35], [45.45, 35.6], [45.47, 36.1], [45.35, 36.6], [45.1, 36.4], [45.03, 35.4], [44.83, 34.97],
  [44.67, 34.42], [44.49, 34.17], [44.39, 33.75], [44.55, 33.45], [45, 33.55], [45.2, 33.37], [45.2, 33], [45.35, 32.5], [45.55, 32.65],
  [45.9, 33.4], [46.1, 33.65], [46.05, 32.8], [46.15, 32.2], [46.5, 31.6], [46.6, 31], [46.48, 30.75], [46.2, 30.5], [45.85, 30.1],
  [45.6, 29.75], [45.35, 29.75], [45.2, 29.65], [45.35, 28.85], [45.45, 28.2], [46, 28.95], [46.45, 30.05], [46.95, 29.95], [47.5, 29.3],
  [48.05, 28.9], [48.49, 27.5], [48.26, 26.62], [48, 26.2], [47.75, 25.2], [47.95, 24.4], [47.95, 23.4], [48, 22.9], [48.15, 22.6],
];
const FRANCE: LatLon[] = [
  [51.09, 2.55], [50.75, 3.2], [50.45, 3.65], [50.3, 4.1], [50, 4.15], [50.17, 4.83], [49.8, 4.85], [49.75, 5.3], [49.52, 5.8],
  [49.47, 6.37], [49.2, 6.75], [49.15, 7], [49.05, 7.6], [48.97, 8.23], [48.6, 7.8], [48.1, 7.6], [47.6, 7.55], [47.5, 7],
  [47.3, 6.95], [47.05, 6.7], [46.8, 6.45], [46.6, 6.15], [46.2, 5.97], [46.15, 6.3], [46.4, 6.5], [46.39, 6.8], [46.1, 7],
  [45.83, 6.86], [45.6, 7.05], [45.15, 6.8], [44.85, 7], [44.4, 6.85], [44.15, 7.4], [43.78, 7.53], [43.7, 7.27], [43.55, 7.05],
  [43.4, 6.75], [43.1, 6.2], [43.1, 5.93], [43.2, 5.4], [43.3, 5.35], [43.35, 4.9], [43.45, 4.3], [43.55, 3.9], [43.3, 3.45],
  [43, 3.05], [42.7, 3.03], [42.43, 3.17], [42.45, 2.5], [42.6, 1.75], [42.8, 0.7], [42.8, 0], [42.85, -0.4], [42.95, -0.9],
  [43.05, -1.4], [43.37, -1.78], [43.5, -1.5], [44, -1.35], [44.65, -1.25], [45.3, -1.15], [45.6, -1.05], [46.15, -1.2], [46.5, -1.8],
  [46.9, -2.15], [47.25, -2.2], [47.5, -2.9], [47.7, -3.4], [47.85, -4.1], [47.8, -4.35], [48.04, -4.73], [48.3, -4.6], [48.4, -4.79],
  [48.65, -4.5], [48.7, -4], [48.85, -3.2], [48.55, -2.75], [48.65, -2], [48.63, -1.51], [49, -1.6], [49.4, -1.85], [49.72, -1.94],
  [49.65, -1.62], [49.7, -1.26], [49.4, -1.18], [49.35, -0.5], [49.28, -0.25], [49.42, 0.23], [49.49, 0.1], [49.75, 0.35], [49.92, 1.08],
  [50.2, 1.6], [50.73, 1.6], [50.95, 1.85], [51.05, 2.37],
];
const CORSE: LatLon[] = [
  [43.03, 9.42], [42.7, 9.45], [41.9, 9.4], [41.6, 9.35], [41.39, 9.2], [41.6, 8.8], [41.92, 8.74], [42.25, 8.55], [42.57, 8.75],
  [42.7, 9.05], [42.68, 9.3], [43, 9.35],
];

// Chaque pays en kilomètres, projeté autour de sa propre latitude : les aires restent justes.
const enKm = (pts: LatLon[], lat0: number): [number, number][] => pts.map(([la, lo]) => [lo * 111.32 * Math.cos((lat0 * Math.PI) / 180), -la * 110.57]);
const aire = (p: [number, number][]) => {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return Math.abs(a) / 2;
};
const centre = (p: [number, number][]): [number, number] => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
// Les superficies : 603 500 km² pour l'Ukraine (la question), environ 551 700 km² pour la France métropolitaine, Corse comprise.
const S_UKRAINE = 603_500, S_FRANCE = 551_700;
const ukKm = enKm(UKRAINE, 48.5);
const frKm = enKm(FRANCE, 46.5), coKm = enKm(CORSE, 46.5);
// Les contours tracés de mémoire sont à 1 ou 2 % près : on les met chacun à sa superficie exacte.
const kUk = Math.sqrt(S_UKRAINE / aire(ukKm));
const kFr = Math.sqrt(S_FRANCE / (aire(frKm) + aire(enKm(CORSE, 42.2))));
// Les deux pays posés l'un sur l'autre, centre sur centre, à 0,18 unité par kilomètre.
const ECH = 0.18, X0 = 188, Y0 = 100;
const poser = (p: [number, number][], c: [number, number], k: number): [number, number][] => p.map(([x, y]) => [X0 + ECH * k * (x - c[0]), Y0 + ECH * k * (y - c[1])]);
const cUk = centre(ukKm), cFr = centre(frKm);
const UK = poser(ukKm, cUk, kUk);
const FR = poser(frKm, cFr, kFr);
const CO = poser(coKm, cFr, kFr);
// La vérification : sur la toile, le rapport des aires suit celui des superficies.
const rapport = (aire(FR) + (aire(CO) * Math.cos((42.2 * Math.PI) / 180)) / Math.cos((46.5 * Math.PI) / 180)) / aire(UK);
if (Math.abs(rapport - S_FRANCE / S_UKRAINE) > 0.01) throw new Error(`geoukraine : rapport des aires ${rapport.toFixed(3)}`);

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

export const dessin: Dessin = (P) => {
  // Le décor : le contour de l'Ukraine, à peine.
  P.trace(UK, { ferme: true, pas: 3, r: 0.6, c: "pale" });
  // La France métropolitaine, à la même échelle, posée dessus.
  P.etape("souffle");
  const [mUk, mFr, mCo] = [masque(UK), masque(FR), masque(CO)];
  for (const [p, m] of [[FR, mFr], [CO, mCo]] as const) {
    P.trace(p, { ferme: true, pas: 1.5, r: 0.8, c: "gris", t0: 0, t1: 0.3 });
    // Un aplat : serré au bord, clairsemé dedans.
    P.semer(m.dans, m.boite, { d: 1.8, r: 0.6, c: "gris", proba: (x, y) => 0.3 + 0.7 * Math.exp(-distBord(x, y, p) / 2.4) });
  }
  P.texte(175, 176, "France", { police: "sans", gras: true, taille: 15, c: "gris" });
  // L'Ukraine : son contour, et tout ce que la France ne couvre pas.
  P.etape("carillon");
  P.trace(UK, { ferme: true, pas: 1.6, r: 0.85, c: "rose", t0: 0, t1: 0.35 });
  P.semer((x, y) => mUk.dans(x, y) && !mFr.dans(x, y) && !mCo.dans(x, y), mUk.boite, {
    d: 2.3,
    proba: (x, y) => (distBord(x, y, UK) > 1.5 ? 1 : 0),
    r: 0.75,
    c: "rose",
    t: (x) => 0.1 + (0.3 * x) / 360,
  });
  P.texte(305, 142, "Ukraine", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// La France glisse d'un bord à l'autre sans jamais couvrir l'Ukraine ; ce qui dépasse respire.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 1) return [3.5 * Math.sin(t * 0.9), 0, 1, 1];
  // Le dedans (r 0,75), pas le contour (r 0,85).
  if (p.e === 2 && p.r < 0.8) return [0, 0, 1 + 0.3 * Math.max(0, Math.sin(t * 1.8)), 1];
  return [0, 0, 1, 1];
};
