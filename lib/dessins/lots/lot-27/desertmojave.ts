/* 74257865-3181-48a5-a542-0fdeff60f5bd — Quel désert, le plus petit des quatre grands déserts d'Amérique du Nord, abrite la ville de Las Vegas ? → Le désert des Mojaves. Le Sud-Ouest américain : le Grand Bassin, le Sonora et le Chihuahua en gris, puis Las Vegas, la Vallée de la Mort et ses 56,7 °C, et le plus petit des quatre, les Mojaves, en rose autour d'elles. */
import { aLaDemande, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "desertmojave";

// Projection simple : x suit la longitude × cos 34°, y suit −latitude ; 12,5 unités par degré de latitude ; le sud du Chihuahua sort du cadre.
// Les limites des déserts sont tracées de mémoire, à grands traits : un schéma, pas un relevé.
const K = 12.5, COS = Math.cos((34 * Math.PI) / 180);
type Pts = [number, number][];
const pr = (lat: number, lon: number): [number, number] => [180 + (lon + 112.5) * K * COS, 120 - (lat - 34.5) * K];
const carte = (pts: Pts): Pts => pts.map(([lat, lon]) => pr(lat, lon));

// La limite entre le Grand Bassin et les Mojaves, d'est en ouest (latitude, longitude).
const NORD_MOJAVE: Pts = [[37.4, -113.4], [37.4, -114.2], [37.4, -115.3], [37.6, -116.4], [37.7, -117.4], [37.2, -118.1]];
// La limite entre les Mojaves et le Sonora, d'ouest en est.
const SUD_MOJAVE: Pts = [[34.0, -116.3], [33.9, -115.8], [34.0, -115.3], [34.3, -114.6], [34.4, -113.9], [34.6, -113.4]];
const MOJAVE = carte([
  ...NORD_MOJAVE, [36.3, -118.1], [35.6, -118.2], [35.1, -118.6], [34.8, -118.7], [34.5, -118.2], [34.35, -117.6], [34.15, -116.9],
  ...SUD_MOJAVE, [35.4, -113.4], [36.2, -113.6], [36.9, -113.5],
]);
const GRAND_BASSIN = carte([
  [43.0, -120.5], [43.2, -118.5], [42.9, -116.5], [42.6, -114.5], [42.3, -113.0], [41.6, -112.2], [40.6, -111.9], [39.5, -111.9],
  [38.6, -112.3], [37.8, -112.9], ...NORD_MOJAVE, [38.2, -119.0], [39.2, -119.8], [40.2, -120.3], [41.3, -120.6], [42.2, -120.9],
]);
// Le Sonora : l'Arizona du Sud-Ouest, le désert du Colorado, la Basse-Californie et le Sonora mexicain, autour du golfe.
const SONORA = carte([
  [34.6, -113.4], [34.2, -112.4], [33.8, -111.6], [33.2, -110.8], [32.3, -110.3], [31.4, -110.3], [30.5, -109.8], [29.5, -109.4],
  [28.3, -109.0], [27.2, -109.2], [26.9, -109.8], [27.9, -110.9], [28.8, -111.95], [29.8, -112.6], [30.7, -113.1], [31.3, -113.55],
  [31.8, -114.8], [31.0, -114.85], [29.8, -114.4], [28.95, -113.55], [27.3, -112.27], [26.0, -111.35], [25.0, -110.7], [24.8, -112.0],
  [25.8, -112.2], [26.7, -113.4], [27.2, -114.2], [27.85, -115.08], [28.0, -114.1], [28.6, -114.3], [30.0, -115.3], [31.5, -115.6],
  [32.5, -116.0], [33.0, -116.4], [33.6, -116.6], ...SUD_MOJAVE.slice(0, -1),
]);
// Le Chihuahua : le Nouveau-Mexique du Sud, l'ouest du Texas, le nord du Mexique jusqu'à San Luis Potosí.
const CHIHUAHUA = carte([
  [34.4, -106.9], [33.8, -106.2], [33.0, -105.6], [32.5, -104.5], [31.8, -103.0], [31.0, -102.2], [30.2, -101.6], [29.5, -101.0],
  [28.5, -101.3], [27.0, -101.0], [25.5, -100.8], [24.0, -100.6], [22.0, -100.5], [22.0, -101.8], [23.5, -103.0], [24.5, -103.8],
  [26.5, -105.0], [28.0, -106.0], [29.5, -107.0], [30.5, -107.8], [31.3, -108.3], [32.0, -107.6], [32.8, -107.2], [33.6, -107.1],
]);
// Le décor : la côte pacifique, la Basse-Californie, le golfe, et la frontière du Mexique.
// La pointe de la Basse-Californie sort du cadre : deux traits, la côte pacifique, puis le golfe.
const COTE_PACIFIQUE = carte([
  [43.0, -124.4], [42.0, -124.2], [40.4, -124.4], [38.9, -123.7], [37.8, -122.5], [36.6, -121.9], [35.6, -121.2], [34.5, -120.5],
  [34.0, -118.5], [33.7, -118.2], [32.5, -117.1], [31.87, -116.6], [30.5, -116.0], [29.6, -115.2], [28.6, -114.3], [28.0, -114.1],
  [27.85, -115.08], [27.2, -114.2], [26.7, -113.4], [25.8, -112.2], [25.5, -112.1],
]);
const GOLFE = carte([
  [25.5, -111.0], [26.0, -111.35], [27.3, -112.27], [28.95, -113.55], [31.0, -114.85], [31.8, -114.8], [31.3, -113.55], [30.7, -113.1],
  [29.8, -112.6], [28.8, -111.95], [27.9, -110.9], [26.9, -109.8], [25.6, -109.05],
]);
const FRONTIERE = carte([
  [32.53, -117.12], [32.72, -114.72], [32.5, -114.8], [31.33, -111.07], [31.33, -108.21], [31.78, -108.21], [31.78, -106.53],
  [30.6, -104.9], [29.6, -104.4], [29.0, -103.2], [29.6, -102.4], [29.8, -101.4], [29.35, -100.9], [28.0, -100.0],
]);
const LAS_VEGAS = pr(36.17, -115.14), VALLEE = pr(36.46, -116.87);

// Un masque de la toile au demi-pixel, rempli une fois par lignes de balayage (une zone écrase les précédentes),
// et la distance de chaque case au bord de sa zone (chanfrein) : le semis ne lit plus que deux tableaux.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: Pts[][]) {
  const zone = new Uint8Array(W * H);
  zones.forEach((polys, z) => {
    for (const poly of polys)
      for (let j = 0; j < H; j++) {
        const y = (j + 0.5) / RES;
        const xs: number[] = [];
        for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
          const [xi, yi] = poly[i], [xk, yk] = poly[k];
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
// 1 le Grand Bassin, 2 le Sonora, 3 le Chihuahua, 4 les Mojaves.
const CARTE = aLaDemande(() => raster([[GRAND_BASSIN], [SONORA], [CHIHUAHUA], [MOJAVE]]));

const desert = (P: Parameters<Dessin>[0], z: number, c: "gris" | "rose", boite: [number, number, number, number], fond: number) =>
  P.semer((x, y) => CARTE().zone(x, y) === z && Math.hypot(x - LAS_VEGAS[0], y - LAS_VEGAS[1]) > 5 && Math.hypot(x - VALLEE[0], y - VALLEE[1]) > 6.5, boite, {
    d: 1.4,
    r: 0.75,
    c,
    proba: (x, y) => fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 1.8),
    t: (_x, y) => (0.3 * y) / 240,
  });

export const dessin: Dessin = (P) => {
  // Le décor : les côtes et la frontière.
  for (const cote of [COTE_PACIFIQUE, GOLFE]) P.trace(cote, { pas: 2.2, r: 0.6, c: "bleu" });
  P.trace(FRONTIERE, { pas: 3.2, r: 0.6, c: "gris" });
  // Trois des quatre grands déserts.
  P.etape("souffle");
  desert(P, 1, "gris", [90, 0, 200, 100], 0.15);
  P.etape("souffle");
  desert(P, 2, "gris", [90, 80, 210, 240], 0.15);
  P.etape("souffle");
  desert(P, 3, "gris", [205, 110, 290, 240], 0.15);
  // Las Vegas.
  P.etape("goutte");
  P.bille(LAS_VEGAS[0], LAS_VEGAS[1], 3.2, "encre", 0);
  P.ligne(LAS_VEGAS[0] + 5, LAS_VEGAS[1] - 1, 206, 86, { pas: 2.2, r: 0.5, c: "encre" });
  P.texte(210, 86, "Las Vegas", { aligne: "left", police: "sans", gras: true, taille: 14, c: "encre" });
  // La Vallée de la Mort, et son record.
  P.etape("goutte");
  P.bille(VALLEE[0], VALLEE[1], 4, "rouge", 0);
  P.ligne(VALLEE[0] - 5, VALLEE[1] + 2, 106, 126, { pas: 2.2, r: 0.5, c: "rouge" });
  P.texte(102, 129, "56,7 °C", { aligne: "right", police: "sans", gras: true, taille: 14, c: "rouge" });
  // Le plus petit des quatre : les Mojaves.
  P.etape("carillon");
  desert(P, 4, "rose", [100, 40, 200, 130], 0.3);
};

// La chaleur fait trembler l'air au-dessus des Mojaves ; la Vallée de la Mort bat.
export const vie: Vie = vies.selon(
  [(p) => p.e === 6, vies.flotte({ ampl: 0.9, v: 3.2, onde: 0.35 })],
  [(p) => p.e === 5 && Math.hypot(p.x - VALLEE[0], p.y - VALLEE[1]) < 4.5, vies.respire(VALLEE[0], VALLEE[1], { ampl: 0.12, v: 3 })],
);
