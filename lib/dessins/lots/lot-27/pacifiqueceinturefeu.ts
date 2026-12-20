/* d7873572-491e-4d35-aa35-102c4da423d6 — Comment appelle-t-on la zone volcanique et sismique en forme de fer à cheval qui borde presque tout le pourtour de l'océan Pacifique ? → La ceinture de feu du Pacifique. Le Pacifique entre ses rives ; des volcans s'allument un à un tout le long du bord, du Chili à la Nouvelle-Zélande, et le fer à cheval se referme sur ses 90 % des séismes. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "pacifiqueceinturefeu";

// Projection simple, centrée sur le Pacifique : x suit la longitude comptée de 0 à 360° vers l'est, y suit −latitude ;
// 1,7 unité par degré. Les côtes sont tracées de mémoire, à grands traits.
type Pts = [number, number][];
const pr = (lat: number, lon: number): [number, number] => [14 + ((lon < 0 ? lon + 360 : lon) - 100) * 1.7, 12 + (65 - lat) * 1.7];
const carte = (pts: Pts): Pts => pts.map(([lat, lon]) => pr(lat, lon));

// L'Asie, du détroit de Béring à la péninsule malaise, refermée hors du cadre (latitude, longitude).
const ASIE = carte([
  [80, 95], [80, -169.7], [66, -169.7], [65, -172], [64.4, -173], [64.7, 177.5], [62.2, 179.5], [61, 173], [59.9, 166], [57, 163],
  [55, 162], [51, 156.7], [54, 155.6], [57.5, 156.5], [59.4, 154], [59.5, 149], [59, 142.5], [54, 137.5], [53.2, 141], [51, 140.5],
  [48, 140], [46, 138], [43.1, 131.9], [41.5, 129.7], [38.3, 128.6], [35.1, 129.1], [34.4, 126.3], [35.8, 126.5], [37.5, 126.6],
  [38.6, 125.1], [39.8, 124.3], [40.9, 121.6], [38.8, 121.2], [37.4, 122.6], [36.2, 120.7], [34.8, 119.3], [32.5, 121], [31.4, 121.9],
  [30.2, 121.9], [28, 121.2], [25.5, 119.6], [24.4, 118.2], [22.6, 114.2], [21.6, 111.7], [20.3, 110.2], [21.5, 108], [20.5, 106.6],
  [18.7, 105.8], [17.2, 107], [16, 108.2], [13.8, 109.2], [12.2, 109.2], [10.4, 107.1], [8.6, 104.8], [10.4, 104.5], [12.5, 102.2],
  [13.6, 100.5], [12.6, 99.95], [10.5, 99.2], [8.2, 100.3], [6.9, 100.5], [6, 102.2], [4, 103.4], [1.4, 104.2], [1.3, 103.6],
  [2.5, 101.5], [4, 100.6], [6.5, 100.1], [8, 98.3], [8, 95],
]);
const ILES: Pts[] = [
  // Le Japon : Kyushu, Shikoku et Honshu d'un tenant, puis Hokkaido.
  [[31, 130.5], [33.9, 130.9], [35.5, 132.5], [37, 136.7], [38, 139.5], [40.5, 140], [41.5, 141], [40, 142], [38.3, 141.5], [36, 140.6], [35, 139.9], [34.6, 138.2], [33.5, 135.8], [34.3, 133], [32, 131.6]],
  [[41.5, 140.1], [43.3, 140.5], [45.5, 141.9], [44, 145.3], [43, 145.5], [42, 143.3], [42.5, 141]],
  // Taïwan, les Philippines (Luçon, les Visayas, Mindanao).
  [[25.3, 121.5], [24, 121.6], [22, 120.8], [23, 120.1], [24.5, 120.6]],
  [[18.5, 120.8], [18.3, 122.2], [16, 122], [14, 124.1], [13.5, 123.5], [14.3, 121.5], [14.5, 120.6], [16.3, 120.3]],
  [[12.6, 124.2], [11.2, 125.6], [10, 125.2], [10.5, 123.5], [11.5, 122.5]],
  [[9.7, 125.5], [7.3, 126.6], [6, 125.3], [7, 122], [8.6, 124.7]],
  // Bornéo, Sulawesi, Sumatra, Java, la Nouvelle-Guinée.
  [[7, 116.9], [4.5, 118.6], [1, 119], [-1, 117], [-3.5, 116], [-4, 114.5], [-3, 111], [-1, 110], [1.5, 109], [2.5, 111], [4, 113.5], [5, 115.3], [6.5, 116.3]],
  [[1.4, 125.1], [0.9, 120.5], [-2.5, 119.2], [-5.6, 119.5], [-4.5, 121.5], [-1, 121.4], [-1.6, 123.2], [0.3, 123], [0.5, 124.5]],
  [[5.5, 95.3], [3.7, 98.7], [1, 101.3], [-1, 103.8], [-3.5, 105.9], [-5.9, 105.8], [-5.5, 104.6], [-3.5, 102.3], [-1, 100.4], [2, 98.8]],
  [[-6, 106], [-6.2, 108.3], [-6.9, 110.4], [-6.9, 112.7], [-7.7, 114.4], [-8.7, 114.5], [-8.4, 111], [-7.8, 108.5], [-6.8, 105.5]],
  [[-0.8, 131.2], [-2.5, 138], [-3.5, 143], [-5.2, 145.8], [-6.6, 147.8], [-10.6, 150.3], [-10.1, 148], [-9, 146.5], [-9, 142.6], [-8, 140], [-7, 138.5], [-4.5, 136.5], [-3.8, 133], [-2.5, 132.2], [-1.5, 130.9]],
  // L'Australie.
  [
    [-10.7, 142.5], [-14, 143.5], [-16.9, 145.8], [-19.3, 146.8], [-23, 150.8], [-25, 152.9], [-28.2, 153.6], [-32.9, 151.8], [-34, 151.2], [-37.5, 150],
    [-37.8, 147.5], [-38.4, 144.9], [-38, 140.6], [-35.6, 138.1], [-34.9, 135.6], [-32.5, 133.6], [-31.6, 131], [-33.9, 123.6], [-35, 117.9], [-34.3, 115.1],
    [-31.9, 115.8], [-27.7, 114.1], [-22, 113.7], [-20.3, 118.6], [-19, 121.5], [-16.5, 123], [-14.5, 125.5], [-14.9, 129.3], [-12.4, 130.8], [-11.2, 132.2],
    [-12.2, 136.5], [-15, 135.5], [-17.5, 140.8], [-15, 141.5], [-12, 141.8],
  ],
  // La Nouvelle-Zélande.
  [[-34.4, 172.7], [-36.8, 174.8], [-37.7, 178.5], [-39.6, 177], [-41.4, 175.2], [-39.4, 173.8], [-37.5, 174.6]],
  [[-40.5, 172.7], [-41.7, 174.3], [-43.8, 173], [-46.6, 169.3], [-46.2, 166.5], [-44, 168.3], [-42, 171.4]],
].map((p) => carte(p as Pts));
// Les Amériques : la côte pacifique de l'Alaska au cap Horn, puis, hors du cadre, la côte atlantique, et de la Colombie à la Nouvelle-Angleterre.
const AMERIQUES = carte([
  [80, -168], [66, -168], [64.5, -165], [63.5, -161], [62.5, -166], [60, -162.5], [58.7, -157.5], [55, -162.5], [54.6, -164.5], [56.5, -157],
  [57.5, -154], [59, -152], [60, -149], [60.5, -146], [59.8, -141], [58.2, -136.5], [55.5, -133], [54.3, -130.4], [50.5, -127.5], [48.4, -124.7],
  [46.2, -124], [42, -124.2], [40.4, -124.4], [38, -122.9], [36.6, -121.9], [34.5, -120.5], [34, -118.5], [32.5, -117.1], [30.5, -116], [27.8, -115],
  [24.6, -112], [22.9, -109.9], [24.2, -110.3], [28, -112.8], [31.8, -114.8], [27.9, -110.9], [25.6, -109], [23.2, -106.4], [20.7, -105.3], [19, -104.3],
  [17.9, -102.2], [16.8, -99.9], [15.7, -96.5], [16.2, -94.8], [14.5, -92.2], [13.9, -90.8], [13.3, -89], [12.5, -87.2], [11.2, -85.9], [9.6, -85.1],
  [9, -83.7], [8, -82.9], [7.2, -80.5], [8.9, -79.5], [7.3, -77.9], [6, -77.4], [3.8, -77.3], [1.8, -78.8], [-1, -80.6], [-2.5, -80],
  [-4.5, -81.3], [-6, -81.1], [-9, -78.6], [-12, -77.2], [-14, -76.3], [-15.8, -74.5], [-18.4, -70.3], [-23.6, -70.4], [-30, -71.4], [-33, -71.7],
  [-37, -73.2], [-41.5, -73.8], [-43, -74], [-46, -75.5], [-50, -75.4], [-52.5, -74.5], [-54, -72], [-55, -69], [-55, -66], [-52.4, -68.4],
  [-47, -65.8], [-42.5, -63.6], [-38.5, -58], [-34.9, -56], [-23, -43], [10.6, -62], [10.6, -66.9], [11.7, -70.2], [12.4, -71.7], [11, -74.8],
  [8.6, -76.9], [9.5, -78.9], [9.35, -79.9], [9, -81], [9.3, -82.2], [10, -83], [10.9, -83.7], [12, -83.75], [15, -83.2], [16, -85],
  [15.8, -87.9], [15.7, -88.6], [17.5, -88.2], [18.5, -88.3], [21.2, -86.8], [21.3, -89.6], [19.8, -90.5], [18.6, -91.8], [18.2, -94.5], [19.2, -96.1],
  [22.3, -97.8], [25.9, -97.2], [27.7, -97.3], [29.3, -94.8], [29.6, -92.3], [29, -89.2], [30.4, -88.1], [29.9, -84.4], [29.1, -83], [27.9, -82.7],
  [25.2, -81.1], [25.8, -80.2], [28.4, -80.6], [30.4, -81.4], [32, -80.9], [33.9, -78], [35.2, -75.5], [36.9, -76], [38.3, -75.1], [39.8, -74],
  [40.6, -74], [41.4, -71.5], [41.7, -70], [42.6, -70.6], [43.6, -70.2], [44.2, -68.8], [44.9, -67], [45.5, -64], [80, -60],
]);

// Les volcans de la ceinture, dans l'ordre du tour : du Chili à l'Alaska, puis de la Sibérie à la Nouvelle-Zélande.
const VOLCANS = carte([
  [-45.9, -73], [-39.4, -71.9], [-33, -70], [-23.4, -67.7], [-16.4, -71.1], [-0.7, -78.4], [4.9, -75.3], [10.5, -84.7], [12.5, -86.7], [14.5, -90.9],
  [19, -98.6], [19.5, -103.6], [41.4, -122.2], [46.2, -122.2], [48.8, -121.8], [60.5, -152.7], [56.9, -158.2], [53.9, -166.9], [52, -174], [52, 178],
  [56.1, 160.6], [50.9, 156.3], [46.5, 151.5], [43.4, 142.7], [35.4, 138.7], [31.6, 130.7], [15.1, 120.4], [13.3, 123.7], [7, 125.4], [1.4, 127.7],
  [-4.1, 145], [-4.3, 152.2], [-6.1, 155.2], [-8.5, 157.9], [-16.5, 168.3], [-20.5, -175.4], [-29.3, -177.9], [-37.5, 177.2], [-39.3, 175.6],
]);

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
const TERRE = aLaDemande(() => raster([[ASIE, AMERIQUES, ...ILES]]));

// Un petit volcan : un cône, et sa bouche qui rougeoie.
function volcan(P: Parameters<Dessin>[0], x: number, y: number) {
  const dans = (px: number, py: number) => py <= y + 2.2 && py >= y - 2.8 && Math.abs(px - x) <= 0.9 + (py - (y - 2.8)) * 0.62;
  P.semer(dans, [x - 4.5, y - 3, x + 4.5, y + 2.4], { d: 0.85, r: 0.55, c: "rouge" });
  P.point(x, y - 4.2, 0.8, "orange", 0.05);
}

const ETIQ: [number, number] = [190, 120];

export const dessin: Dessin = (P) => {
  // Le décor : les terres autour du Pacifique, au trait.
  P.semer((x, y) => TERRE().zone(x, y) === 1, [0, 0, 360, 240], { d: 1.3, r: 0.6, c: "gris", proba: (x, y) => 0.07 + 0.93 * Math.exp(-TERRE().bord(x, y) / 1.4) });
  // Les volcans s'allument un à un le long du bord, et le fer à cheval se referme.
  VOLCANS.forEach(([x, y], k) => {
    const fin = k === VOLCANS.length - 1;
    P.etape(fin ? "carillon" : "tic");
    if (k > 0) {
      const [a, b] = VOLCANS[k - 1];
      const L = Math.hypot(x - a, y - b);
      for (let s = 3; s < L - 3; s += 2.4) P.point(a + ((x - a) * s) / L, b + ((y - b) * s) / L, 0.6, "orange", (0.08 * s) / L);
    }
    volcan(P, x, y);
    if (fin) P.texte(ETIQ[0], ETIQ[1], "90 % des séismes", { police: "sans", gras: true, taille: 16, c: "rouge" });
  });
};

// Une lueur fait le tour de la ceinture, d'un volcan à l'autre.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 0) return [0, 0, 1, 1];
  const n = VOLCANS.length;
  let u = (p.e - 1 - ((t * 9) % (n + 6))) / 3;
  u = Math.exp(-u * u);
  return [0, -0.8 * u, 1 + 0.5 * u, 1];
};
