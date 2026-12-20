/* 6c50943d-b440-49bb-8949-49ab136af3a3 — Quelle est la deuxième plus grande île du monde, partagée entre deux pays, avec environ 775 000 km² ? → La Nouvelle-Guinée. L'île entière, sa moitié occidentale indonésienne puis sa moitié orientale, la Papouasie-Nouvelle-Guinée, et au carillon la frontière qui la coupe le long du 141e méridien. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "guineefrontiere";

type LatLon = [number, number][];
// Projection simple : x suit la longitude × cos(5,5°), y suit −latitude.
const LAT0 = -5.5, LON0 = 140.85, S = 15.5, COS = Math.cos((5.5 * Math.PI) / 180);
const pt = ([la, lo]: readonly [number, number]): [number, number] => [180 + (lo - LON0) * COS * S, 108 - (la - LAT0) * S];

// Le contour, de mémoire, par quelques caps sûrs (latitude, longitude), coupé en deux au 141e méridien.
// La frontière réelle suit ce méridien, à un petit crochet près le long de la Fly : on la trace droite.
const OUEST: LatLon = [
  [-9.1, 141.0], [-8.5, 140.4], [-8.2, 139.0], [-8.4, 138.3], [-7.2, 138.6], [-5.9, 138.2], [-4.8, 136.6], [-4.1, 135.2], [-3.9, 134.0], [-3.65, 133.75],
  [-2.9, 132.3], [-2.6, 132.8], [-2.4, 133.4], [-2.0, 132.2], [-1.4, 131.4], [-0.9, 131.2], [-0.5, 131.4], [-0.35, 132.0], [-0.4, 132.9], [-0.87, 134.08],
  [-1.5, 134.1], [-2.5, 134.4], [-3.3, 135.0], [-3.37, 135.5], [-2.6, 135.9], [-1.75, 137.2], [-1.85, 138.75], [-2.55, 140.7], [-2.6, 141.0],
];
const EST: LatLon = [
  [-2.6, 141.0], [-2.68, 141.3], [-3.15, 142.35], [-3.55, 143.65], [-3.85, 144.5], [-4.6, 145.4], [-5.2, 145.8], [-5.9, 147.0], [-6.6, 147.85], [-6.73, 147.0],
  [-7.4, 147.6], [-8.4, 148.3], [-9.1, 149.3], [-9.8, 149.8], [-10.23, 150.88], [-10.65, 150.2], [-10.2, 149.0], [-9.45, 147.2], [-8.4, 146.0], [-7.96, 145.77],
  [-7.7, 144.5], [-8.6, 143.5], [-9.07, 143.2], [-9.15, 142.0], [-9.1, 141.0],
];
const PX = [OUEST.map(pt), EST.map(pt)];
const [NX, NY] = pt([-2.6, 141.0]), [SX, SY] = pt([-9.1, 141.0]);


// Un masque raster, calculé une fois au chargement : la zone de chaque demi-pixel (remplissage par lignes),
// et sa distance au bord le plus proche (transformée de chanfrein). Le semis ne lit plus que deux tableaux.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: (readonly (readonly [number, number])[])[][]) {
  const zone = new Uint8Array(W * H);
  zones.forEach((polys, z) => {
    for (const poly of polys)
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

// 1 la moitié indonésienne, 2 la Papouasie-Nouvelle-Guinée.
const CARTE = aLaDemande(() => raster([[PX[0]], [PX[1]]]));
const boiteDe = (z: number): [number, number, number, number] => {
  const tous = PX[z - 1];
  return [Math.min(...tous.map((p) => p[0])) - 1, Math.min(...tous.map((p) => p[1])) - 1, Math.max(...tous.map((p) => p[0])) + 1, Math.max(...tous.map((p) => p[1])) + 1];
};

export const dessin: Dessin = (P) => {
  // La moitié occidentale : des provinces indonésiennes.
  P.etape("souffle");
  // La frontière ne fait pas de bord ici : elle viendra au carillon.
  const loinDeLaFrontiere = (x: number, y: number) => Math.min(CARTE().bord(x, y), 99) + (Math.abs(x - NX) < CARTE().bord(x, y) ? 99 : 0);
  P.semer((x, y) => CARTE().zone(x, y) === 1, boiteDe(1), {
    d: 1.35,
    r: 0.72,
    c: "encre",
    proba: (x, y) => 0.1 + 0.9 * Math.exp(-loinDeLaFrontiere(x, y) / 1.6),
    t: (x) => (0.3 * (x - 20)) / 170,
  });
  P.texte(100, 178, "Indonésie", { police: "sans", gras: true, taille: 15, c: "encre" });
  // La moitié orientale : la Papouasie-Nouvelle-Guinée.
  P.etape("souffle");
  P.semer((x, y) => CARTE().zone(x, y) === 2, boiteDe(2), {
    d: 1.35,
    r: 0.72,
    c: "orange",
    proba: (x, y) => 0.1 + 0.9 * Math.exp(-loinDeLaFrontiere(x, y) / 1.6),
    t: (x) => (0.3 * (x - 180)) / 170,
  });
  P.texte(250, 40, "Papouasie-Nouvelle-Guinée", { police: "sans", gras: true, taille: 12.5, c: "orange" });
  // La frontière, qui tombe du nord au sud le long du 141e méridien.
  P.etape("carillon");
  P.ligne(NX, NY - 6, SX, SY + 6, { pas: 2.2, r: 1.15, c: "rose", t0: 0, t1: 0.45 });
};

// Une lueur descend le long de la frontière, du nord au sud.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const u = p.y - NY - ((t * 60) % (SY - NY + 80)) + 20;
  return [0, 0, 1 + 0.9 * Math.exp(-(u * u) / 120), 1];
};
