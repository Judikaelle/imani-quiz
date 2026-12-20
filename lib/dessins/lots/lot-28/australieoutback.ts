/* 71b6c29c-9f7c-4b57-bf6f-cce9540830fb — Comment surnomme-t-on familièrement la vaste région désertique et peu peuplée qui couvre l'intérieur de l'Australie ? → L'Outback. Le contour de l'Australie : un liseré serré de points le long des côtes, surtout à l'est et au sud-est, où vit presque toute la population ; au carillon, l'immense intérieur se sème à peine, en orange : l'Outback. */
import { aLaDemande, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "australieoutback";

// Projection simple : x suit la longitude × cos 27°, y suit −latitude ; 6,3 unités par degré de latitude.
const K = 6.3, COS = Math.cos((27 * Math.PI) / 180);
const pr = (lat: number, lon: number): [number, number] => [180 + (lon - 133.5) * K * COS, 120 + (-26.5 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(([lat, lon]) => pr(lat, lon));

// L'Australie, de mémoire, en (latitude, longitude) : du cap York, la côte est vers le sud, puis le sud, l'ouest et le nord.
const CONTINENT = carte([
  [-10.7, 142.5], [-15.5, 145.25], [-16.9, 145.8], [-19.25, 146.8], [-21.1, 149.2], [-22.4, 150.5], [-23.4, 150.8], [-23.85, 151.3],
  [-24.85, 152.35], [-25.2, 153.2], [-27.4, 153.4], [-28.64, 153.64], [-30.3, 153.1], [-31.4, 152.9], [-32.9, 151.8], [-33.85, 151.3],
  [-34.4, 150.9], [-35.1, 150.75], [-37.05, 149.9], [-37.5, 149.95], [-38.0, 147.8], [-39.1, 146.4], [-38.4, 145.3], [-38.3, 144.6],
  [-38.85, 143.5], [-38.4, 142.5], [-38.35, 141.6], [-36.8, 139.85], [-35.55, 138.9], [-35.6, 138.1], [-34.9, 138.5], [-34.2, 138.1],
  [-35.25, 137.0], [-34.0, 137.5], [-32.5, 137.75], [-33.0, 137.6], [-34.7, 135.85], [-32.8, 134.2], [-32.1, 133.7], [-31.5, 131.1],
  [-31.7, 128.9], [-33.6, 123.9], [-33.85, 121.9], [-35.0, 117.9], [-34.37, 115.13], [-33.53, 115.0], [-33.3, 115.6], [-31.95, 115.75],
  [-28.8, 114.6], [-27.7, 114.15], [-26.15, 113.15], [-24.9, 113.65], [-21.8, 114.15], [-21.65, 115.1], [-20.65, 116.7], [-20.3, 118.6],
  [-19.5, 121.0], [-17.95, 122.2], [-16.4, 122.9], [-17.0, 123.6], [-15.0, 125.0], [-13.75, 126.95], [-14.9, 128.1], [-14.9, 129.4],
  [-13.5, 129.9], [-12.45, 130.85], [-11.2, 132.0], [-12.0, 133.5], [-12.2, 136.8], [-13.8, 136.0], [-14.7, 135.5], [-15.8, 136.5],
  [-16.6, 138.5], [-17.5, 140.8], [-15.0, 141.6], [-12.6, 141.85],
]);
const TASMANIE = carte([[-40.7, 144.7], [-41.15, 146.4], [-40.9, 148.3], [-43.1, 148.0], [-43.64, 146.83], [-42.2, 145.2]]);
// Les grandes villes, toutes sur la côte : Sydney, Melbourne, Brisbane, Perth, Adelaide.
const VILLES = carte([[-33.87, 151.21], [-37.81, 144.96], [-27.47, 153.03], [-31.95, 115.86], [-34.93, 138.6]]);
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
const TERRE = aLaDemande(() => raster([CONTINENT, TASMANIE], [20, 4, 340, 236]));
// Le poids d'un lieu : près d'une grande ville, beaucoup de monde ; ailleurs sur la côte, un peu.
const VILLE = (x: number, y: number) => Math.max(...VILLES.map(([a, b]) => Math.exp(-((x - a) ** 2 + (y - b) ** 2) / 900)));

export const dessin: Dessin = (P) => {
  // Le décor : le contour du continent et de la Tasmanie.
  for (const c of [CONTINENT, TASMANIE]) P.trace(c, { ferme: true, pas: 2.2, r: 0.6, c: "gris" });
  // Les habitants : un liseré serré sur les côtes, surtout près des grandes villes.
  P.etape("souffle");
  P.semer((x, y) => TERRE().dans(x, y) && TERRE().bord(x, y) < 9, [20, 4, 340, 236], {
    d: 1.2,
    r: 0.8,
    c: "encre",
    proba: (x, y) => {
      const v = VILLE(x, y);
      return Math.exp(-TERRE().bord(x, y) / (1.5 + 4 * v)) * (0.15 + 0.85 * v);
    },
    t: (x, y) => 0.4 * (1 - VILLE(x, y)),
  });
  // L'Outback : l'immense intérieur, à peine semé.
  P.etape("carillon");
  P.semer((x, y) => TERRE().dans(x, y) && TERRE().bord(x, y) > 10 && !(Math.abs(x - 172) < 46 && Math.abs(y - 118) < 14), [20, 4, 340, 236], {
    d: 4.2,
    r: 0.75,
    c: (x, y) => (P.rng() < 0.3 + 0.4 * Math.min(1, (TERRE().bord(x, y) - 10) / 30) ? "orange" : "jaune"),
    proba: () => 0.55,
    t: (x, y) => 0.4 * Math.max(0, 1 - (TERRE().bord(x, y) - 10) / 50),
  });
  P.texte(172, 118, "Outback", { police: "sans", gras: true, taille: 22, c: "rose" });
};

// La chaleur fait trembler l'intérieur ; les côtes peuplées scintillent, une lueur fait le tour du continent.
export const vie: Vie = vies.selon(
  [(p) => p.e === 2, vies.flotte({ ampl: 0.9, v: 1.4, onde: 0.05 })],
  [(p) => p.e === 1, vies.lueur(180, 120, { v: 0.18, ampl: 0.6 })],
);
