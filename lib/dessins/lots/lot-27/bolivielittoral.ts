/* 405edf9f-fc2c-40ea-9fea-17ff7ca9e1fa — Quel est le plus vaste pays enclavé (sans accès à la mer) d'Amérique du Sud ? → La Bolivie. Le centre de l'Amérique du Sud : le littoral perdu se dessine en pointillé rose, le Chili le recouvre, puis la Bolivie s'allume, enfermée dans les terres, avec le lac Titicaca. */
import { aLaDemande, distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "bolivielittoral";

// Projection simple : x suit la longitude × cos 17°, y suit −latitude ; de 8,5° S à 27° S.
type LL = readonly (readonly [number, number])[];
const K = 11.5, COS = Math.cos((17 * Math.PI) / 180);
const pr = ([lat, lon]: readonly [number, number]): [number, number] => [60 + (lon + 78) * COS * K, 14 + (-8.5 - lat) * K];
const geo = (pts: LL) => pts.map(pr);

// Le continent, de mémoire (latitude, longitude) : la côte pacifique, le cap Horn, l'Atlantique, refermé par le nord.
const CONTINENT = geo([
  [12.46, -71.67], [11.25, -74.2], [10.4, -75.55], [8.6, -76.9], [7.2, -77.9], [3.9, -77.2], [1.0, -79.7], [-1.0, -80.8], [-2.2, -81.0],
  [-3.6, -80.5], [-4.68, -81.33], [-5.8, -81.05], [-6.8, -79.9], [-8.1, -79.05], [-9.1, -78.6], [-12.05, -77.15], [-13.7, -76.25],
  [-15.35, -75.2], [-17.0, -72.0], [-18.35, -70.37], [-18.48, -70.32], [-19.6, -70.21], [-20.21, -70.15], [-21.43, -70.06], [-22.09, -70.2],
  [-22.6, -70.28], [-23.1, -70.5], [-23.65, -70.4], [-24.0, -70.52], [-25.4, -70.48], [-26.35, -70.65], [-27.07, -70.85], [-29.95, -71.35],
  [-33.05, -71.6], [-40, -73.3], [-40, -40], [-23.0, -43.2], [-12.97, -38.5], [-5.48, -35.26], [-2.53, -44.3], [0.03, -51.07], [8.6, -60.4], [12.0, -70.0],
]);
// Le Chili du nord, de la frontière péruvienne à 29° S : la côte, puis la crête des Andes (Bolivie, Argentine).
const CHILI = geo([
  [-18.35, -70.37], [-18.48, -70.32], [-19.6, -70.21], [-20.21, -70.15], [-21.43, -70.06], [-22.09, -70.2], [-22.6, -70.28], [-23.1, -70.5],
  [-23.65, -70.4], [-24.0, -70.52], [-25.4, -70.48], [-26.35, -70.65], [-27.07, -70.85], [-29.0, -71.3], [-29.0, -69.9], [-27.1, -68.55],
  [-25.5, -68.4], [-24.4, -68.25], [-23.24, -67.03], [-22.82, -67.18], [-22.83, -67.88], [-21.3, -68.18], [-20.6, -68.55], [-19.28, -68.64],
  [-18.2, -69.1], [-17.5, -69.47],
]);
// La Bolivie d'aujourd'hui : le Chili, l'Argentine, le Paraguay, le Brésil, le Pérou.
const BOLIVIE = geo([
  [-17.5, -69.47], [-18.2, -69.1], [-19.28, -68.64], [-20.6, -68.55], [-21.3, -68.18], [-22.83, -67.88], [-22.82, -67.18], [-22.09, -65.6],
  [-22.0, -64.9], [-22.73, -64.37], [-22.1, -63.9], [-22.1, -62.65], [-21.0, -62.3], [-20.1, -62.25], [-19.3, -59.1], [-20.17, -58.16],
  [-19.0, -57.65], [-17.6, -57.7], [-16.3, -58.4], [-15.3, -60.2], [-13.5, -61.9], [-11.9, -65.0], [-9.8, -65.4], [-10.0, -66.8],
  [-10.95, -69.57], [-12.5, -68.66], [-14.0, -69.0], [-15.3, -69.3], [-16.56, -69.04], [-17.2, -69.6],
]);
// Le littoral perdu, de l'embouchure du Loa au 24e parallèle : un schéma, pas une frontière d'archive.
const LITTORAL = geo([
  [-21.43, -70.06], [-22.09, -70.2], [-22.6, -70.28], [-23.1, -70.5], [-23.65, -70.4], [-24.0, -70.52], [-24.0, -68.3], [-23.24, -67.03],
  [-22.82, -67.18], [-22.83, -67.88], [-21.3, -68.18],
]);
// Le lac Titicaca, à cheval sur la frontière du Pérou.
const TITICACA = geo([
  [-15.2, -69.75], [-15.5, -70.05], [-15.85, -70.0], [-16.05, -69.6], [-16.2, -69.1], [-16.45, -68.85], [-16.3, -68.6], [-16.05, -68.75],
  [-15.75, -69.05], [-15.35, -69.4],
]);
const CENTRE_LITTORAL = pr([-22.7, -68.9]);
const ETIQUETTE_BOLIVIE = pr([-16.6, -63.6]);
const ETIQUETTE_CHILI = pr([-23.0, -70.9]);

// Un masque raster, calculé une fois : la zone de chaque demi-pixel (les dernières recouvrent les premières),
// et sa distance au plus proche changement de zone (chanfrein, deux passes).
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
// 0 la mer, 1 la terre, 2 le Chili, 3 la Bolivie, 4 le Titicaca.
const CARTE = aLaDemande(() => raster([CONTINENT, CHILI, BOLIVIE, TITICACA]));

// La carte s'efface vers ses bords : seule la région utile se dessine.
const lisse = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const fondu = (x: number, y: number) => lisse(6, 30, x) * lisse(354, 330, x) * lisse(4, 20, y) * lisse(236, 220, y);

/** Une zone : serrée le long de son bord, clairsemée dedans. */
function zone(P: Pinceau, zs: number[], c: Couleur | ((x: number, y: number) => Couleur), fond: number, d: number, boite: [number, number, number, number], libre?: (x: number, y: number) => boolean) {
  P.semer((x, y) => zs.includes(CARTE().zone(x, y)) && (!libre || libre(x, y)), boite, {
    d,
    r: (x, y) => (CARTE().bord(x, y) < 1.5 ? 0.8 : 0.62),
    c,
    proba: (x, y) => (fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 2.2)) * fondu(x, y),
    t: (x) => (0.3 * x) / 360,
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : la terre, et le Pacifique le long de la côte.
  zone(P, [1, 2, 3, 4], (x, y) => (CARTE().zone(x, y) === 1 && CARTE().bord(x, y) < 1.5 ? "gris" : "pale"), 0.12, 1.9, [3, 3, 357, 237]);
  const [cx, cy] = ETIQUETTE_CHILI;
  P.semer((x, y) => CARTE().zone(x, y) === 0 && !(x > cx - 42 && x < cx + 3 && Math.abs(y - cy) < 10), [3, 3, 200, 237], {
    d: 3,
    r: 0.65,
    c: "bleu",
    proba: (x, y) => Math.exp(-CARTE().bord(x, y) / 14) * fondu(x, y),
  });
  // Le littoral d'avant la guerre du Pacifique, en pointillé rose.
  P.etape("goutte");
  P.trace(LITTORAL, { ferme: true, pas: 2.2, r: 1.1, c: "rose", t0: 0, t1: 0.35 });
  // Il passe au Chili.
  P.etape("faux");
  zone(P, [2], "gris", 0.3, 1.5, [130, 60, 200, 237], (x, y) => distBord(x, y, LITTORAL) > 1.4);
  P.texte(cx, cy, "Chili", { aligne: "right", police: "sans", gras: true, taille: 14, c: "encre" });
  // La Bolivie, enfermée dans les terres, et son lac.
  P.etape("carillon");
  const [ex, ey] = ETIQUETTE_BOLIVIE;
  zone(P, [3], "rose", 0.22, 1.5, [140, 20, 290, 185], (x, y) => !(Math.abs(x - ex) < 30 && Math.abs(y - ey) < 10));
  zone(P, [4], "bleu", 0.6, 1.1, [140, 70, 180, 110]);
  P.texte(ex, ey, "Bolivie", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Le littoral perdu luit comme un souvenir, une lueur fait son tour ; le Titicaca ondule.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose" && p.e === 1) {
    const a = Math.atan2(p.y - CENTRE_LITTORAL[1], p.x - CENTRE_LITTORAL[0]) / (2 * Math.PI) + 0.5;
    let u = (a - t * 0.25) % 1;
    if (u < 0) u += 1;
    return [0, 0, 1 + 0.9 * Math.exp(-(Math.min(u, 1 - u) ** 2) / 0.004), 1];
  }
  if (p.c === "bleu" && p.e === 3) return [0.6 * Math.sin(t * 2 + p.y * 0.4), 0, 1, 1];
  return [0, 0, 1, 1];
};
