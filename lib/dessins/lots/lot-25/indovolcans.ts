/* 9db8117d-9fa3-4e32-a837-a134af36b170 — Quel pays possède le plus grand nombre de volcans en activité historique, ceux dont une éruption est connue par des récits écrits ? → L'Indonésie. La carte de l'Indonésie, puis ses 75 volcans en activité historique en petits triangles le long de l'arc : le Krakatoa et le Tambora d'abord, les autres d'ouest en est, et « 75 » au carillon. */
import { aLaDemande, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "indovolcans";

type LatLon = [number, number][];
// Projection simple : x suit la longitude × cos(2,5°), y suit −latitude.
const LAT0 = -2.5, LON0 = 113, S = 8.6, COS = Math.cos((2.5 * Math.PI) / 180);
const pt = ([la, lo]: readonly [number, number]): [number, number] => [180 + (lo - LON0) * COS * S, 100 - (la - LAT0) * S];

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

// Toute la terre en une zone (1), sans les frontières : seuls comptent ici les volcans.
const TERRES: LatLon[] = [SUMATRA, JAVA, MADURA, [...KALIMANTAN_COTE, ...MALAISIE_COTE.slice(1, -1)], SULAWESI, GUINEE_OUEST, ...MOYENNES, ...VOISINS.filter((v) => v !== MALAISIE_BORNEO && v !== GUINEE_EST)];
const CARTE = aLaDemande(() => raster([TERRES.map((poly) => poly.map(pt))]));

// L'arc volcanique, par des volcans dont la place est sûre (latitude, longitude) ; les 75 triangles y sont répartis
// à intervalles réguliers : leurs places sont schématiques, seuls le Krakatoa et le Tambora sont à la leur.
const KRAKATOA: [number, number] = [-6.1, 105.42], TAMBORA: [number, number] = [-8.25, 118.0];
const ARCS: LatLon[] = [
  // Sumatra, Java et les petites îles de la Sonde, jusqu'à Pantar.
  [
    [5.45, 95.65], [4.85, 96.6], [3.17, 98.39], [0.69, 99.54], [-0.38, 100.47], [-1.7, 101.26], [-3.52, 102.62], [-4.02, 103.12], [-5.25, 104.27],
    KRAKATOA, [-6.75, 106.85], [-7.25, 108.06], [-7.24, 109.21], [-7.54, 110.44], [-7.93, 112.31], [-8.1, 113.0], [-8.1, 114.2], [-8.3, 115.45],
    [-8.41, 116.46], TAMBORA, [-8.2, 119.06], [-8.7, 120.6], [-8.77, 121.82], [-8.5, 122.8], [-8.3, 123.5], [-8.5, 124.1],
  ],
  // L'arc de Banda, de Wetar à Banda Api.
  [[-6.64, 126.65], [-7.13, 128.67], [-6.73, 129.5], [-6.3, 130.0], [-5.53, 130.29], [-4.52, 129.87]],
  // Le nord de Sulawesi et les Sangihe.
  [[0.75, 124.42], [1.36, 124.79], [2.3, 125.37], [3.67, 125.5]],
  // Halmahera.
  [[0.32, 127.4], [0.8, 127.33], [1.38, 127.53], [1.69, 127.88]],
];
const VOLCANS = 75;
/** Les places : réparties sur chaque arc selon sa longueur, à pas régulier. */
const PLACES: [number, number][] = (() => {
  const px = ARCS.map((a) => a.map(pt));
  const longueurs = px.map((a) => a.slice(1).reduce((s, q, k) => s + Math.hypot(q[0] - a[k][0], q[1] - a[k][1]), 0));
  const total = longueurs.reduce((s, l) => s + l, 0);
  // Una-Una, seul dans le golfe de Tomini, compte pour un.
  const reste = VOLCANS - 1;
  const parts = longueurs.map((l) => (l / total) * reste);
  const nombres = parts.map(Math.floor);
  const ordre = parts.map((p, k) => [p - Math.floor(p), k]).sort((a, b) => b[0] - a[0]);
  const manque = reste - nombres.reduce((s, n) => s + n, 0);
  for (let k = 0; k < manque; k++) nombres[ordre[k][1]]++;
  const places: [number, number][] = [];
  px.forEach((a, k) => {
    const L = longueurs[k], n = nombres[k];
    for (let m = 0; m < n; m++) {
      let d = ((m + 0.5) * L) / n;
      for (let s = 1; s < a.length; s++) {
        const l = Math.hypot(a[s][0] - a[s - 1][0], a[s][1] - a[s - 1][1]);
        if (d <= l || s === a.length - 1) {
          const u = Math.min(1, d / l);
          places.push([a[s - 1][0] + (a[s][0] - a[s - 1][0]) * u, a[s - 1][1] + (a[s][1] - a[s - 1][1]) * u]);
          break;
        }
        d -= l;
      }
    }
  });
  places.push(pt([-0.17, 121.6]));
  // Le Krakatoa et le Tambora prennent la place du triangle le plus proche.
  for (const v of [KRAKATOA, TAMBORA]) {
    const [x, y] = pt(v);
    let m = 0;
    places.forEach(([a, b], k) => { if (Math.hypot(a - x, b - y) < Math.hypot(places[m][0] - x, places[m][1] - y)) m = k; });
    places[m] = [x, y];
  }
  return places;
})();
if (PLACES.length !== VOLCANS) throw new Error(`indovolcans : ${PLACES.length} volcans au lieu de 75`);
const [KX, KY] = pt(KRAKATOA), [TX, TY] = pt(TAMBORA);
const celebre = ([x, y]: [number, number]) => (x === KX && y === KY) || (x === TX && y === TY);
const AUTRES = PLACES.filter((p) => !celebre(p)).sort((a, b) => a[0] - b[0]);
if (AUTRES.length !== VOLCANS - 2) throw new Error("indovolcans : le Krakatoa et le Tambora ne sont pas parmi les 75");

/** Un volcan : un petit triangle plein, la pointe en haut. */
function volcan(P: Pinceau, x: number, y: number, c: "rouge" | "rose", t: number, h = 1.9) {
  const dedans = (px: number, py: number) => py <= y + h && py >= y - h && Math.abs(px - x) <= ((py - (y - h)) / (2 * h)) * h * 1.1;
  P.semer(dedans, [x - h * 1.2, y - h, x + h * 1.2, y + h], { d: 0.62, r: 0.45, c, essais: 30, t: () => t + 0.03 * P.rng() });
}
/** Une étiquette reliée à son volcan par un trait pointillé. */
function legende(P: Pinceau, [x, y]: [number, number], [lx, ly]: [number, number], s: string) {
  P.ligne(x, y + 5, lx, ly - 13, { pas: 2.2, r: 0.5, c: "rose", t0: 0.05, t1: 0.2 });
  P.texte(lx, ly, s, { police: "sans", gras: true, taille: 13, c: "rose" });
}
const PAR_ETAPE = 7;

export const dessin: Dessin = (P) => {
  // L'archipel.
  P.etape("souffle");
  P.semer((x, y) => CARTE().zone(x, y) === 1, [2, 2, 358, 238], {
    d: 1.1,
    r: 0.62,
    c: "gris",
    proba: (x, y) => 0.2 + 0.8 * Math.exp(-CARTE().bord(x, y) / 1.4),
    t: (x) => (0.3 * x) / 360,
  });
  // Le Krakatoa (1883), puis le Tambora (1815).
  P.etape("goutte");
  volcan(P, KX, KY, "rose", 0, 3);
  legende(P, [KX, KY], [KX - 14, KY + 50], "Krakatoa");
  P.etape("goutte");
  volcan(P, TX, TY, "rose", 0, 3);
  legende(P, [TX, TY], [TX + 6, TY + 36], "Tambora");
  // Les 73 autres, d'ouest en est.
  for (let k = 0; k < AUTRES.length; k += PAR_ETAPE) {
    const fin = k + PAR_ETAPE >= AUTRES.length;
    P.etape(fin ? "carillon" : "tic");
    AUTRES.slice(k, k + PAR_ETAPE).forEach(([x, y], j) => volcan(P, x, y, "rouge", 0.02 * j));
    if (fin) P.texte(62, 214, "75", { police: "titre", taille: 40, c: "rouge" });
  }
};

// Les volcans s'allument tour à tour, le long de l'arc.
export const vie: Vie = vies.tour(AUTRES, { filtre: (p) => p.c === "rouge", v: 9, ampl: 1.6 });
