/* dcbbe0a8-15cf-40f3-8577-49b208c66dbf — Quelle est la plus grande île de la mer Méditerranée, avec environ 25 700 km², appartenant à l'Italie et dominée par le volcan actif de l'Etna ? → La Sicile. Le bout de la botte italienne en décor, la Sicile qui se pose en face, l'Etna qui fume, et au carillon le mince détroit de Messine qui les sépare. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "siciledetroit";

// Projection simple : x suit la longitude × cos(37,6°), y suit −latitude ; 95 unités par degré de latitude.
const S = 95, COS = Math.cos((37.6 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon - 14.52) * COS * S, 120 - (lat - 37.745) * S];

// La Sicile, de mémoire (latitude, longitude), du cap Peloro dans le sens des aiguilles d'une montre.
const SICILE: [number, number][] = [
  [38.266, 15.648], [38.26, 15.61], [38.19, 15.56], [38.05, 15.46], [37.98, 15.42], [37.92, 15.35], [37.85, 15.29], [37.73, 15.21],
  [37.61, 15.17], [37.5, 15.09], [37.4, 15.07], [37.23, 15.22], [37.06, 15.29], [37.0, 15.34], [36.9, 15.16], [36.74, 15.12],
  [36.69, 15.15], [36.64, 15.08], [36.72, 14.85], [36.78, 14.55], [36.89, 14.43], [37.06, 14.25], [37.1, 13.94], [37.15, 13.75],
  [37.29, 13.53], [37.39, 13.28], [37.5, 13.08], [37.58, 12.83], [37.65, 12.59], [37.8, 12.43], [37.81, 12.42], [38.02, 12.5],
  [38.06, 12.6], [38.18, 12.73], [38.07, 12.82], [38.03, 12.88], [38.05, 13.0], [38.15, 13.08], [38.22, 13.3], [38.12, 13.36],
  [38.11, 13.54], [37.98, 13.7], [38.04, 14.02], [38.16, 14.74], [38.14, 14.97], [38.14, 15.05], [38.22, 15.24], [38.27, 15.23],
  [38.24, 15.43], [38.29, 15.52],
];
// La pointe de la Calabre, refermée au nord hors du cadre.
const CALABRE: [number, number][] = [
  [39.4, 15.9], [39.13, 16.07], [38.9, 16.22], [38.73, 16.16], [38.68, 15.9], [38.62, 15.83], [38.55, 15.93], [38.43, 15.9], [38.36, 15.85], [38.29, 15.8],
  [38.255, 15.716], [38.235, 15.672], [38.215, 15.64], [38.17, 15.635], [38.11, 15.645], [38.02, 15.645], [37.955, 15.68],
  [37.92, 15.78], [37.925, 16.06], [38.09, 16.15], [38.24, 16.27], [38.32, 16.4], [38.45, 16.57], [38.69, 16.55], [38.82, 16.62], [38.9, 17.1], [39.4, 17.1],
];
const ILE = SICILE.map(pt), BOTTE = CALABRE.map(pt);
const ETNA = pt([37.75, 14.99]);

// Un masque raster, calculé une fois au chargement : la zone de chaque demi-pixel (remplissage par lignes),
// et sa distance au bord le plus proche (transformée de chanfrein). Le semis ne lit plus que deux tableaux.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: (readonly (readonly [number, number])[])[]) {
  const zone = new Uint8Array(W * H);
  zones.forEach((poly, z) => {
    for (let j = 0; j < H; j++) {
      const y = (j + 0.5) / RES;
      const xs: number[] = [];
      for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
        const [xi, yi] = poly[i];
        const [xk, yk] = poly[k];
        if (yi > y !== yk > y) xs.push(((xk - xi) * (y - yi)) / (yk - yi) + xi);
      }
      xs.sort((a, b) => a - b);
      for (let m = 0; m + 1 < xs.length; m += 2)
        for (let i = Math.max(0, Math.ceil(xs[m] * RES - 0.5)); i < Math.min(W, Math.ceil(xs[m + 1] * RES - 0.5)); i++) zone[j * W + i] = z + 1;
    }
  });
  const bord = new Float32Array(W * H).fill(1e9);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const z = zone[j * W + i];
      if ((i > 0 && zone[j * W + i - 1] !== z) || (i < W - 1 && zone[j * W + i + 1] !== z) || (j > 0 && zone[(j - 1) * W + i] !== z) || (j < H - 1 && zone[(j + 1) * W + i] !== z)) bord[j * W + i] = 0.5;
    }
  const D = Math.SQRT2;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      let v = bord[j * W + i];
      if (i > 0) v = Math.min(v, bord[j * W + i - 1] + 1);
      if (j > 0) {
        v = Math.min(v, bord[(j - 1) * W + i] + 1);
        if (i > 0) v = Math.min(v, bord[(j - 1) * W + i - 1] + D);
        if (i < W - 1) v = Math.min(v, bord[(j - 1) * W + i + 1] + D);
      }
      bord[j * W + i] = v;
    }
  for (let j = H - 1; j >= 0; j--)
    for (let i = W - 1; i >= 0; i--) {
      let v = bord[j * W + i];
      if (i < W - 1) v = Math.min(v, bord[j * W + i + 1] + 1);
      if (j < H - 1) {
        v = Math.min(v, bord[(j + 1) * W + i] + 1);
        if (i < W - 1) v = Math.min(v, bord[(j + 1) * W + i + 1] + D);
        if (i > 0) v = Math.min(v, bord[(j + 1) * W + i - 1] + D);
      }
      bord[j * W + i] = v;
    }
  const cellule = (x: number, y: number) => Math.min(H - 1, Math.max(0, Math.floor(y * RES))) * W + Math.min(W - 1, Math.max(0, Math.floor(x * RES)));
  return { zone: (x: number, y: number) => zone[cellule(x, y)], bord: (x: number, y: number) => bord[cellule(x, y)] / RES };
}
// 1 la Sicile, 2 la Calabre, 0 la mer.
const CARTE = aLaDemande(() => raster([ILE, BOTTE]));

// L'axe du détroit : pour chaque ligne, le milieu entre la dernière côte sicilienne et la première côte calabraise.
const AXE = aLaDemande((): [number, number][] => {
  const axe: [number, number][] = [];
  const [x0, y0] = pt([38.32, 15.3]), [, y1] = pt([37.9, 15.3]);
  for (let y = Math.ceil(y0); y <= y1; y += 2) {
    let sic = -1, cal = -1;
    for (let x = x0; x < x0 + 70; x += 0.5) {
      const z = CARTE().zone(x, y);
      if (z === 1) sic = x;
      else if (z === 2 && sic > 0 && cal < 0) cal = x;
    }
    if (sic > 0 && cal > 0) axe.push([(sic + cal) / 2, y]);
  }
  return axe;
});

const dansLeCadre = (x: number, y: number) => x > 3 && x < 357 && y > 3 && y < 237;
/** Une terre : serrée le long de sa côte, clairsemée dedans, coupée au bord du cadre. */
function terre(P: Pinceau, z: number, c: Couleur, fond: number, libre: (x: number, y: number) => boolean) {
  P.semer((x, y) => dansLeCadre(x, y) && CARTE().zone(x, y) === z && libre(x, y), [3, 3, 357, 237], {
    d: 1.6,
    r: (x, y) => (CARTE().bord(x, y) < 1.4 ? 0.75 : 0.6),
    c,
    proba: (x, y) => fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 2.4),
    t: (x) => (0.3 * x) / 360,
  });
}
// Ce que l'île laisse libre : son nom, et l'Etna.
const NOM = pt([37.5, 14.05]);
const libre = (x: number, y: number) => !(Math.abs(x - NOM[0]) < 30 && Math.abs(y - NOM[1]) < 9) && Math.hypot(x - ETNA[0], y - ETNA[1] + 2) > 9;

export const dessin: Dessin = (P) => {
  if (AXE().length < 8) throw new Error(`siciledetroit : le détroit ne se trouve que sur ${AXE().length} lignes`);
  // Le décor : le bout de la botte.
  terre(P, 2, "gris", 0.16, () => true);
  // La Sicile.
  P.etape("souffle");
  terre(P, 1, "encre", 0.18, libre);
  P.texte(NOM[0], NOM[1], "Sicile", { police: "sans", gras: true, taille: 16, c: "encre" });
  // L'Etna, et sa fumée.
  P.etape("goutte");
  const [ex, ey] = ETNA;
  P.semer((x, y) => y <= ey + 5 && y >= ey - 6 && Math.abs(x - ex) <= ((y - (ey - 6)) / 11) * 9, [ex - 9, ey - 6, ex + 9, ey + 5], { d: 1.1, r: 0.7, c: "orange" });
  for (let k = 0; k < 26; k++) {
    const u = k / 25, a = P.rng() * Math.PI * 2, rr = 1 + 3.5 * u * P.rng();
    P.point(ex + 7 * u * u + rr * Math.cos(a), ey - 8 - 16 * u + rr * Math.sin(a), 0.9 - 0.3 * u, "gris", 0.3 * u);
  }
  // Le détroit de Messine, entre l'île et la botte.
  P.etape("carillon");
  AXE().forEach(([x, y], k) => P.point(x, y, 1.15, "rose", (0.3 * k) / AXE().length));
  P.texte(AXE()[AXE().length - 1][0] + 10, AXE()[AXE().length - 1][1] + 14, "Messine", { police: "sans", gras: true, taille: 14, c: "rose", aligne: "left" });
};

// La fumée de l'Etna monte et se couche ; l'eau du détroit file du nord au sud.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "gris" && p.e === 2) {
    const h = Math.max(0, ETNA[1] - 8 - p.y);
    return [1.6 * (h / 16) * Math.sin(t * 1.1), -0.8 * (h / 16) * (1 + Math.sin(t * 1.1 + 1)), 1, 1];
  }
  if (p.c === "rose" && p.e === 3) {
    const u = p.y - (((t * 30) % 70) + AXE()[0][1] - 15);
    return [0, 0, 1 + 0.7 * Math.exp(-(u * u) / 40), 1];
  }
  return [0, 0, 1, 1];
};
