/* 10bf9240-6200-4869-aa2e-c11bb28e5dd2 — Quel est le plus grand État archipel du monde, composé de plus de 17 000 îles ? → L'Indonésie. La carte de l'Indonésie, ses cinq grandes îles l'une après l'autre, puis les îles moyennes et les semis de petites îles qui s'allument d'ouest en est, jusqu'aux 17 000 au carillon. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "indoarchipel";

type LatLon = [number, number][];
// Projection simple : x suit la longitude × cos(2,5°), y suit −latitude.
const LAT0 = -2.5, LON0 = 118, S = 6.75, COS = Math.cos((2.5 * Math.PI) / 180);
const pt = ([la, lo]: readonly [number, number]): [number, number] => [180 + (lo - LON0) * COS * S, 112 - (la - LAT0) * S];

// Les contours, de mémoire, en (latitude, longitude) : la forme se reconnaît, elle n'est pas exacte.
const SUMATRA: LatLon = [
  [5.6, 95.3], [5.55, 95.9], [5.25, 96.8], [5.2, 97.5], [4.6, 98.0], [4.0, 98.3], [3.7, 98.7], [3.2, 99.4], [2.9, 99.8], [2.2, 100.7], [1.7, 101.45],
  [1.5, 102.2], [1.0, 102.9], [0.3, 103.7], [-0.5, 103.6], [-1.0, 104.3], [-1.6, 104.5], [-2.3, 105.2], [-3.0, 105.9], [-4.0, 105.9], [-4.9, 105.9],
  [-5.85, 105.75], [-5.6, 105.3], [-5.85, 104.65], [-5.5, 104.1], [-4.9, 103.5], [-4.3, 102.9], [-3.8, 102.3], [-2.8, 101.4], [-2.0, 100.9],
  [-1.0, 100.35], [0.0, 99.8], [0.5, 99.2], [1.75, 98.8], [2.3, 98.1], [2.9, 97.6], [3.7, 96.9], [4.1, 96.15], [4.6, 95.7], [5.3, 95.2],
];
const JAVA: LatLon = [
  [-6.75, 105.2], [-6.4, 105.8], [-5.93, 106.0], [-6.05, 106.5], [-6.1, 106.85], [-5.93, 107.0], [-6.2, 107.7], [-6.25, 108.3], [-6.7, 108.6],
  [-6.85, 109.1], [-6.9, 109.7], [-6.95, 110.4], [-6.45, 110.8], [-6.7, 111.4], [-6.85, 112.0], [-6.9, 112.6], [-7.2, 112.7], [-7.62, 112.9],
  [-7.7, 113.6], [-7.7, 114.0], [-7.8, 114.4], [-8.2, 114.4], [-8.75, 114.55], [-8.5, 113.9], [-8.4, 113.3], [-8.3, 112.5], [-8.25, 111.5],
  [-8.1, 110.8], [-8.0, 110.3], [-7.85, 109.8], [-7.7, 109.0], [-7.8, 108.5], [-7.6, 107.8], [-7.4, 107.0], [-7.0, 106.5], [-6.9, 106.1], [-6.8, 105.5],
];
const MADURA: LatLon = [[-6.9, 112.75], [-6.85, 113.5], [-6.95, 114.1], [-7.15, 113.9], [-7.2, 113.0]];
// Bornéo : la côte indonésienne (Kalimantan) de Sebatik à Tanjung Datu, la malaisienne de Tanjung Datu à Sebatik, et la frontière entre les deux.
const KALIMANTAN_COTE: LatLon = [
  [4.17, 117.85], [3.3, 117.6], [2.2, 117.9], [1.6, 118.9], [1.0, 118.95], [0.1, 117.5], [-0.6, 117.4], [-1.25, 116.85], [-2.0, 116.5], [-3.0, 116.2],
  [-3.6, 116.0], [-4.1, 115.0], [-4.15, 114.6], [-3.4, 114.5], [-3.4, 113.5], [-3.1, 112.5], [-3.4, 111.8], [-2.9, 110.6], [-3.0, 110.3], [-1.8, 110.0],
  [-1.0, 109.4], [0.0, 109.2], [0.8, 108.9], [1.6, 109.1], [2.08, 109.64],
];
const MALAISIE_COTE: LatLon = [
  [2.08, 109.64], [1.7, 110.3], [1.6, 110.6], [2.1, 111.2], [2.5, 111.4], [2.9, 111.9], [3.2, 113.0], [4.4, 114.0], [4.9, 114.9], [5.3, 115.3],
  [5.9, 116.0], [6.4, 116.5], [7.0, 116.85], [6.6, 117.2], [5.85, 118.1], [5.4, 119.25], [4.9, 118.6], [4.45, 118.6], [4.17, 117.85],
];
const FRONTIERE_BORNEO: LatLon = [
  [2.08, 109.64], [1.3, 110.1], [1.0, 110.8], [1.0, 111.5], [1.2, 112.0], [1.0, 112.8], [1.5, 113.5], [1.4, 114.0], [2.0, 114.6], [2.5, 115.0],
  [3.2, 115.5], [4.0, 115.6], [4.3, 115.8], [4.3, 116.5], [4.35, 117.2], [4.17, 117.85],
];
const KALIMANTAN: LatLon = [...KALIMANTAN_COTE, ...FRONTIERE_BORNEO.slice(1, -1)];
const MALAISIE_BORNEO: LatLon = [...MALAISIE_COTE, ...[...FRONTIERE_BORNEO].reverse().slice(1, -1)];
const SULAWESI: LatLon = [
  [1.6, 125.15], [1.5, 124.8], [0.95, 124.0], [0.9, 123.0], [1.0, 122.0], [1.1, 121.0], [1.0, 120.3], [0.5, 119.9], [-0.7, 119.8], [-1.5, 119.3],
  [-2.6, 118.9], [-3.5, 118.85], [-4.0, 119.6], [-5.1, 119.4], [-5.6, 119.9], [-5.6, 120.4], [-5.0, 120.3], [-4.0, 120.4], [-3.0, 120.3], [-3.5, 121.0],
  [-4.05, 121.6], [-4.9, 121.6], [-5.4, 122.0], [-5.6, 122.6], [-4.6, 123.2], [-3.9, 122.7], [-3.0, 122.3], [-2.3, 121.9], [-1.7, 121.5], [-1.5, 122.2],
  [-1.0, 123.0], [-0.9, 123.35], [-0.7, 122.4], [-0.9, 121.6], [-1.3, 120.8], [-0.7, 120.2], [0.4, 120.3], [0.45, 121.5], [0.5, 123.0], [0.7, 124.0],
  [1.0, 124.6], [1.3, 125.2],
];
// La Nouvelle-Guinée, coupée au 141e méridien : la moitié ouest est indonésienne.
const GUINEE_OUEST: LatLon = [
  [-9.1, 141.0], [-8.5, 140.4], [-8.2, 138.6], [-7.2, 138.6], [-5.9, 138.2], [-4.8, 136.6], [-4.1, 135.2], [-3.9, 134.0], [-3.7, 133.7], [-2.9, 132.3],
  [-2.4, 133.4], [-2.0, 132.2], [-1.4, 131.4], [-0.9, 131.2], [-0.4, 132.0], [-0.4, 132.9], [-0.9, 134.1], [-2.0, 134.2], [-3.2, 135.0], [-2.6, 135.6],
  [-1.6, 136.4], [-1.8, 137.9], [-2.4, 140.0], [-2.6, 141.0],
];
const GUINEE_EST: LatLon = [[-2.6, 141.0], [-3.5, 143.6], [-5.2, 145.8], [-5.9, 147.0], [-6.6, 147.9], [-7.4, 147.6], [-8.4, 148.3], [-9.1, 149.3], [-9.1, 143.2], [-9.1, 141.0]];
// Les îles moyennes, de mémoire elles aussi.
const MOYENNES: LatLon[] = [
  [[-8.1, 114.45], [-8.05, 115.1], [-8.3, 115.7], [-8.6, 115.45], [-8.85, 115.15], [-8.4, 114.6]], // Bali
  [[-8.25, 116.1], [-8.25, 116.6], [-8.85, 116.55], [-8.9, 116.05], [-8.6, 115.85]], // Lombok
  [[-8.3, 116.85], [-8.05, 117.7], [-8.0, 118.25], [-8.2, 118.85], [-8.25, 119.15], [-8.7, 119.1], [-8.9, 118.5], [-9.05, 117.5], [-8.95, 117.0], [-8.6, 116.75]], // Sumbawa
  [[-8.45, 119.8], [-8.3, 120.5], [-8.35, 121.5], [-8.25, 122.3], [-8.05, 122.9], [-8.35, 123.0], [-8.55, 122.4], [-8.8, 121.8], [-8.85, 120.6], [-8.75, 119.9]], // Flores
  [[-9.45, 119.05], [-9.5, 119.9], [-9.95, 120.8], [-10.3, 120.6], [-9.9, 119.4], [-9.75, 118.95]], // Sumba
  [[-10.2, 123.55], [-9.95, 123.9], [-9.3, 124.5], [-9.05, 125.0], [-9.45, 125.0], [-9.9, 124.4], [-10.35, 123.7]], // Timor occidental
  [[-8.2, 124.4], [-8.15, 125.1], [-8.35, 125.15], [-8.4, 124.4]], // Alor
  [[-7.65, 126.0], [-7.6, 126.8], [-7.95, 126.8], [-7.95, 126.0]], // Wetar
  [[2.3, 128.0], [1.5, 128.3], [1.3, 128.7], [0.9, 128.6], [0.6, 127.95], [0.2, 128.4], [-0.6, 128.3], [-0.3, 127.75], [0.5, 127.6], [1.2, 127.5], [1.8, 127.8]], // Halmahera
  [[-2.8, 128.0], [-2.75, 129.4], [-3.0, 130.0], [-3.4, 130.85], [-3.85, 130.4], [-3.4, 129.5], [-3.35, 128.5], [-3.1, 128.0]], // Seram
  [[-3.05, 126.1], [-3.15, 126.9], [-3.5, 127.2], [-3.85, 126.8], [-3.75, 126.0]], // Buru
  [[-1.5, 105.3], [-1.6, 106.0], [-2.3, 106.7], [-3.0, 106.6], [-2.5, 105.8], [-2.0, 105.15]], // Bangka
  [[-2.5, 107.6], [-2.6, 108.2], [-3.1, 108.3], [-3.2, 107.7]], // Belitung
  [[1.5, 97.1], [1.2, 97.6], [0.6, 97.9], [0.7, 97.5]], // Nias
  [[2.9, 95.8], [2.7, 96.3], [2.45, 96.4], [2.6, 95.9]], // Simeulue
  [[-1.0, 98.6], [-1.15, 99.0], [-1.6, 99.3], [-1.55, 98.9]], // Siberut
];
// Les voisins, pâles : la péninsule malaise, le nord de Bornéo, l'est de la Nouvelle-Guinée et le Timor oriental.
const VOISINS: LatLon[] = [
  [[7.5, 99.6], [6.5, 100.1], [5.4, 100.3], [4.0, 100.6], [3.0, 101.3], [2.4, 101.9], [1.6, 103.0], [1.3, 103.6], [1.4, 104.25], [2.5, 103.8], [3.8, 103.4], [5.3, 103.1], [6.2, 102.3], [7.5, 101.0]],
  MALAISIE_BORNEO,
  GUINEE_EST,
  [[-9.05, 125.0], [-8.55, 125.6], [-8.35, 127.3], [-8.6, 126.9], [-9.0, 126.0], [-9.45, 125.0]],
];

// Les zones : 1 Sumatra, 2 Java, 3 Kalimantan, 4 Sulawesi, 5 la Papouasie indonésienne, 6 les îles moyennes, 7 les voisins.
const ZONES: LatLon[][] = [[SUMATRA], [JAVA, MADURA], [KALIMANTAN], [SULAWESI], [GUINEE_OUEST], MOYENNES, VOISINS];
const PX = ZONES.map((z) => z.map((poly) => poly.map(pt)));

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
const CARTE = aLaDemande(() => raster(PX));
/** La boîte d'une zone, rognée au cadre. */
const boiteDe = (z: number): [number, number, number, number] => {
  const tous = PX[z - 1].flat();
  return [
    Math.max(2, Math.min(...tous.map((p) => p[0])) - 1),
    Math.max(2, Math.min(...tous.map((p) => p[1])) - 1),
    Math.min(358, Math.max(...tous.map((p) => p[0])) + 1),
    Math.min(238, Math.max(...tous.map((p) => p[1])) + 1),
  ];
};

// Les semis de petites îles, par archipel (latitude, longitude, rayon en degrés, nombre de points), d'ouest en est.
const SEMIS: [number, number, number, number][] = [
  [2.4, 96.2, 0.45, 8], [0.4, 98.1, 0.5, 9], [-2.0, 99.9, 0.8, 12], [0.9, 104.2, 0.75, 22], [-0.2, 104.6, 0.45, 9], [3.1, 106.2, 0.4, 9],
  [3.9, 108.1, 0.55, 11], [-5.75, 106.6, 0.25, 6], [-5.85, 110.45, 0.2, 5], [-6.95, 115.5, 0.5, 9], [-8.6, 119.5, 0.3, 6], [-8.35, 123.7, 0.45, 10],
  [-4.9, 119.3, 0.3, 7], [-6.4, 120.6, 0.4, 7], [-5.2, 123.2, 0.7, 13], [-1.6, 124.0, 0.9, 13], [3.6, 125.9, 0.8, 11], [-1.2, 127.6, 0.55, 9],
  [2.3, 128.4, 0.3, 5], [-4.6, 129.9, 0.3, 6], [-7.9, 128.6, 0.9, 9], [-7.6, 131.5, 0.55, 9], [-5.6, 132.8, 0.5, 10], [-6.2, 134.4, 0.55, 11],
  [-0.5, 130.6, 0.8, 22], [-1.3, 136.0, 0.6, 11],
];
const LOTS_DE_SEMIS = 5;

export const dessin: Dessin = (P) => {
  // Le décor : les voisins, pâles.
  P.semer((x, y) => CARTE().zone(x, y) === 7, boiteDe(7), { d: 2.2, r: 0.55, c: "pale", proba: (x, y) => 0.15 + 0.85 * Math.exp(-CARTE().bord(x, y) / 1.5) });
  // Les cinq grandes îles, l'une après l'autre.
  for (const z of [1, 2, 3, 4, 5]) {
    P.etape("goutte");
    const [x0, , x1] = boiteDe(z);
    P.semer((x, y) => CARTE().zone(x, y) === z, boiteDe(z), {
      d: 1.0,
      r: 0.72,
      c: "encre",
      proba: (x, y) => 0.22 + 0.78 * Math.exp(-CARTE().bord(x, y) / 1.6),
      t: (x) => (0.3 * (x - x0)) / Math.max(1, x1 - x0),
    });
  }
  // Les îles moyennes, d'un souffle.
  P.etape("souffle");
  P.semer((x, y) => CARTE().zone(x, y) === 6, boiteDe(6), { d: 0.95, r: 0.7, c: "encre", proba: (x, y) => 0.3 + 0.7 * Math.exp(-CARTE().bord(x, y) / 1.3), t: (x) => (0.35 * x) / 360 });
  // Puis les petites, par centaines, d'ouest en est.
  const parLot = Math.ceil(SEMIS.length / LOTS_DE_SEMIS);
  for (let k = 0; k < LOTS_DE_SEMIS; k++) {
    const fin = k === LOTS_DE_SEMIS - 1;
    P.etape(fin ? "carillon" : "tic");
    for (const [la, lo, R, n] of SEMIS.slice(k * parLot, (k + 1) * parLot)) {
      const [cx, cy] = pt([la, lo]);
      const rpx = R * S;
      let poses = 0;
      for (let essai = 0; essai < n * 30 && poses < n; essai++) {
        const a = P.rng() * 2 * Math.PI, u = Math.sqrt(P.rng()) * rpx;
        const x = cx + u * Math.cos(a), y = cy + u * 0.8 * Math.sin(a);
        if (CARTE().zone(x, y) !== 0 || CARTE().bord(x, y) < 1.2) continue;
        P.point(x, y, 0.55 + 0.4 * P.rng(), "rose", 0.15 * P.rng());
        poses++;
      }
    }
    if (fin) {
      P.texte(250, 34, "17 000 îles", { police: "sans", gras: true, taille: 17, c: "rose" });
      P.texte(112, 196, "Indonésie", { police: "sans", gras: true, taille: 15, c: "encre" });
    }
  }
};

// Les petites îles scintillent : une vague passe sur l'archipel, d'ouest en est.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const u = p.x - (((t * 80) % 420) - 30);
  return [0, 0, 1 + 0.8 * Math.exp(-(u * u) / 400), 1];
};
