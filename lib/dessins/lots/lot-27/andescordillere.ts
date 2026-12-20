/* aebc49f3-5210-4784-8514-a91105fd61e7 — Quelle chaîne de montagnes continentale, la plus longue du monde, s'étend le long de la côte ouest de l'Amérique du Sud ? → La cordillère des Andes. L'Amérique du Sud ; la chaîne se dresse le long du Pacifique, du Venezuela à la Terre de Feu, puis ses 7 000 km au carillon. */
import { aLaDemande, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "andescordillere";

// Projection simple : x suit la longitude × cos 20°, y suit −latitude ; de 12,5° N à 56° S.
type LL = readonly (readonly [number, number])[];
const K = 3.2, COS = Math.cos((20 * Math.PI) / 180);
const pr = ([lat, lon]: readonly [number, number]): [number, number] => [78 + (lon + 81.6) * COS * K, 10 + (12.5 - lat) * K];

// Le continent, de mémoire (latitude, longitude) : la Guajira, le Pacifique, le cap Horn, l'Atlantique, les Guyanes.
const CONTINENT = (
  [
    [12.46, -71.67], [11.25, -74.2], [10.9, -74.9], [10.4, -75.55], [9.4, -75.8], [8.6, -76.9], [8.0, -77.4], [7.2, -77.9], [5.5, -77.5],
    [3.9, -77.2], [2.6, -78.4], [1.8, -78.8], [1.0, -79.7], [0.0, -80.1], [-1.0, -80.8], [-2.2, -81.0], [-3.0, -80.2], [-3.6, -80.5],
    [-4.68, -81.33], [-5.8, -81.05], [-6.8, -79.9], [-8.1, -79.05], [-9.1, -78.6], [-12.05, -77.15], [-13.7, -76.25], [-15.35, -75.2],
    [-17.0, -72.0], [-18.48, -70.32], [-20.2, -70.15], [-23.65, -70.4], [-25.4, -70.5], [-29.95, -71.35], [-33.05, -71.6], [-36.8, -73.05],
    [-39.8, -73.25], [-41.8, -73.9], [-43.5, -74.2], [-46.5, -75.6], [-50.0, -75.4], [-52.5, -74.7], [-53.9, -72.0], [-55.0, -69.0],
    [-55.98, -67.27], [-54.8, -65.2], [-53.8, -67.7], [-52.33, -68.35], [-51.6, -69.2], [-50.0, -68.5], [-47.75, -65.9], [-45.9, -67.5],
    [-44.9, -65.6], [-42.5, -63.6], [-42.2, -64.5], [-41.0, -65.1], [-40.8, -62.9], [-38.8, -62.2], [-38.55, -58.74], [-38.0, -57.55],
    [-36.3, -56.75], [-35.5, -57.2], [-34.6, -58.4], [-34.4, -57.8], [-34.9, -56.2], [-34.97, -54.95], [-33.75, -53.37], [-32.0, -52.1],
    [-30.5, -50.3], [-28.5, -48.8], [-27.6, -48.5], [-25.5, -48.5], [-23.95, -46.33], [-23.0, -44.3], [-22.9, -42.0], [-21.6, -41.0],
    [-20.3, -40.3], [-18.6, -39.7], [-16.4, -39.05], [-12.97, -38.5], [-10.9, -37.05], [-9.65, -35.7], [-8.05, -34.88], [-5.48, -35.26],
    [-4.9, -37.0], [-3.72, -38.5], [-2.8, -40.5], [-2.53, -44.3], [-0.8, -47.0], [-0.2, -48.4], [0.03, -51.07], [1.7, -49.9], [2.9, -50.9],
    [4.4, -51.6], [4.9, -52.3], [5.85, -55.2], [6.8, -58.15], [8.6, -60.4], [9.8, -61.5], [10.6, -62.3], [10.7, -63.5], [10.45, -64.2],
    [10.1, -65.0], [10.6, -66.9], [10.5, -68.0], [11.4, -69.6], [12.0, -70.0], [11.6, -70.2], [11.0, -71.2], [11.8, -71.4],
  ] as LL
).map(pr);

// La crête, du nord au sud, par des sommets sûrs : Mérida, le Cocuy, le Ruiz, Chimborazo, Huascarán, Misti,
// Parinacota, Licancabur, Llullaillaco, Ojos del Salado, Aconcagua, Villarrica, Tronador, San Valentín, Fitz Roy, Paine, Darwin.
const CRETE: LL = [
  [10.0, -69.6], [8.54, -71.05], [7.7, -72.2], [6.45, -72.3], [4.9, -75.3], [2.9, -76.0], [1.2, -77.3], [-0.03, -77.99], [-1.47, -78.82],
  [-3.0, -79.1], [-5.0, -79.3], [-7.0, -78.3], [-9.12, -77.6], [-11.0, -76.2], [-13.33, -72.55], [-15.82, -71.88], [-16.29, -71.41],
  [-18.17, -69.14], [-21.3, -68.18], [-22.83, -67.88], [-24.72, -68.54], [-27.11, -68.54], [-32.65, -70.01], [-36.86, -71.38],
  [-39.42, -71.93], [-41.16, -71.88], [-46.59, -73.35], [-49.27, -73.04], [-50.95, -73.0], [-53.0, -72.6], [-54.6, -69.5],
];

// La crête, découpée selon sa longueur tracée (grand cercle d'un sommet à l'autre) : elle se dresse du nord au sud.
// Ce tracé mesure plus que les « environ 7 000 km » de l'information (les détours d'un sommet à l'autre) : il n'est pas une mesure.
const RAD = Math.PI / 180;
const km = ([a, b]: readonly [number, number], [c, d]: readonly [number, number]) =>
  2 * 6371 * Math.asin(Math.sqrt(Math.sin(((c - a) * RAD) / 2) ** 2 + Math.cos(a * RAD) * Math.cos(c * RAD) * Math.sin(((d - b) * RAD) / 2) ** 2));
const CUMUL = CRETE.reduce<number[]>((acc, p, k) => [...acc, k ? acc[k - 1] + km(CRETE[k - 1], p) : 0], []);
const TOTAL = CUMUL[CUMUL.length - 1];

/** Le point de la crête à la distance s, et sa normale. */
function surLaCrete(s: number): { x: number; y: number; nx: number; ny: number } {
  let k = 1;
  while (k < CUMUL.length - 1 && CUMUL[k] < s) k++;
  const u = (s - CUMUL[k - 1]) / (CUMUL[k] - CUMUL[k - 1] || 1);
  const [ax, ay] = pr(CRETE[k - 1]);
  const [bx, by] = pr(CRETE[k]);
  const L = Math.hypot(bx - ax, by - ay) || 1;
  return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u, nx: -(by - ay) / L, ny: (bx - ax) / L };
}
const Y_NORD = pr(CRETE[0])[1], Y_SUD = pr(CRETE[CRETE.length - 1])[1];

/** Le masque du continent, par lignes de balayage au demi-pixel, et la distance à la côte, en chanfrein. */
const RES = 2, W = 360 * RES, H = 240 * RES;
const TERRE = aLaDemande(() => {
  const dans = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) {
    const y = (j + 0.5) / RES, xs: number[] = [];
    for (let i = 0, k = CONTINENT.length - 1; i < CONTINENT.length; k = i++) {
      const [xi, yi] = CONTINENT[i], [xk, yk] = CONTINENT[k];
      if (yi > y !== yk > y) xs.push(((xk - xi) * (y - yi)) / (yk - yi) + xi);
    }
    xs.sort((a, b) => a - b);
    for (let m = 0; m + 1 < xs.length; m += 2)
      for (let i = Math.max(0, Math.ceil(xs[m] * RES - 0.5)); i < Math.min(W, Math.ceil(xs[m + 1] * RES - 0.5)); i++) dans[j * W + i] = 1;
  }
  const bord = new Float32Array(W * H);
  for (let n = 0; n < W * H; n++) bord[n] = dans[n] ? 1e9 : 0;
  const pas = (n: number, m: number, c: number) => { if (bord[m] + c < bord[n]) bord[n] = bord[m] + c; };
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const n = j * W + i;
      if (!dans[n]) continue;
      if (i > 0) pas(n, n - 1, 1);
      if (j > 0) { pas(n, n - W, 1); if (i > 0) pas(n, n - W - 1, 1.414); if (i < W - 1) pas(n, n - W + 1, 1.414); }
    }
  for (let j = H - 1; j >= 0; j--)
    for (let i = W - 1; i >= 0; i--) {
      const n = j * W + i;
      if (!dans[n]) continue;
      if (i < W - 1) pas(n, n + 1, 1);
      if (j < H - 1) { pas(n, n + W, 1); if (i < W - 1) pas(n, n + W + 1, 1.414); if (i > 0) pas(n, n + W - 1, 1.414); }
    }
  const cellule = (x: number, y: number) => Math.min(H - 1, Math.max(0, Math.floor(y * RES))) * W + Math.min(W - 1, Math.max(0, Math.floor(x * RES)));
  return { dans: (x: number, y: number) => dans[cellule(x, y)] === 1, bord: (x: number, y: number) => bord[cellule(x, y)] / RES };
});

export const dessin: Dessin = (P) => {
  // Le décor : le continent, la côte en gris.
  P.semer(TERRE().dans, [60, 6, 240, 234], {
    d: 1.6,
    r: (x, y) => (TERRE().bord(x, y) < 1.6 ? 0.72 : 0.55),
    c: (x, y) => (TERRE().bord(x, y) < 1.6 ? "gris" : "pale"),
    proba: (x, y) => 0.1 + 0.9 * Math.exp(-TERRE().bord(x, y) / 1.4),
  });
  // La cordillère se dresse le long du Pacifique, du nord au sud : des pics serrés, comme sur une carte.
  P.etape("souffle");
  const PAS_KM = 5.4 / (K * 0.009); // un pic tous les 5,4 pixels (un degré, 111 km, fait K pixels)
  for (let s = 0, k = 0; s <= TOTAL; s += PAS_KM, k++) {
    const q = surLaCrete(s);
    const h = 5.5 + 3 * Math.abs(Math.sin(k * 1.7)), demi = 3.2;
    const dt = (1.3 * s) / TOTAL;
    for (let j = 0; j <= 7; j++) {
      const u = j / 7;
      P.point(q.x - demi + demi * u, q.y + h / 2 - h * u, 0.85, "rose", dt);
      if (j < 7) P.point(q.x + demi - demi * u, q.y + h / 2 - h * u, j < 4 ? 0.85 : 0.7, "rose", dt);
    }
  }
  // Sa longueur.
  P.etape("carillon");
  P.texte(262, 178, "7 000 km", { police: "titre", taille: 28, c: "rose" });
};

// Une lueur descend la chaîne, du Venezuela à la Terre de Feu.
export const vie: Vie = vies.vague({ filtre: (p) => p.c === "rose", axe: "y", v: 70, ampl: 0.7, large: 160, long: Y_SUD - Y_NORD + 40 });
