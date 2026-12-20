/* 09899647-7b3b-43c5-9029-30f4a405d7a6 — Quel massif forestier tropical d'Afrique centrale est le deuxième plus grand du monde après la forêt amazonienne ? → Forêt du bassin du Congo. L'Afrique centrale et ses frontières : la forêt s'étend en vert, puis ses six pays s'allument un à un (Cameroun, Guinée équatoriale, Gabon, Congo, Centrafrique, RDC), le sixième au carillon. */
import { aLaDemande, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "congoforetsixpays";

type LatLon = [number, number];
// Projection simple (près de l'équateur) : x suit la longitude, y suit −latitude ; 12 unités par degré.
const K = 12;
const pr = ([lat, lon]: LatLon): [number, number] => [180 + (lon - 19.5) * K, 120 - (lat - 0.5) * K];

// De mémoire, en (latitude, longitude). Les terres : la côte du golfe de Guinée, du delta du Niger à l'Angola ; au-delà, le bord de la carte.
const TERRES: LatLon[] = [
  [9.5, 6.0], [9.5, 33], [-8.5, 33], [-8.5, 13.4], [-7.0, 12.8], [-6.05, 12.3], [-5.75, 12.2], [-5.0, 12.0], [-4.78, 11.86], [-3.9, 11.1],
  [-3.4, 10.65], [-2.6, 10.0], [-1.5, 9.2], [-0.65, 8.7], [0.4, 9.45], [1.0, 9.35], [2.0, 9.8], [2.9, 9.9], [3.9, 9.5], [4.0, 9.0],
  [4.5, 8.6], [4.5, 8.0], [4.4, 7.0], [4.3, 6.1],
];
// Bioko, l'île de la Guinée équatoriale.
const BIOKO: LatLon[] = Array.from({ length: 16 }, (_, k): LatLon => [3.5 + 0.33 * Math.sin((k * Math.PI) / 8), 8.75 + 0.27 * Math.cos((k * Math.PI) / 8)]);
// Les frontières, en traits.
const FRONTIERES: LatLon[][] = [
  [[4.6, 8.6], [5.9, 9.4], [6.6, 10.6], [7.1, 11.3], [8.0, 11.9], [9.5, 12.8]], // Nigeria – Cameroun
  [[2.17, 9.82], [2.17, 11.33], [2.2, 13.3], [2.15, 14.5], [2.2, 16.2]], // Cameroun au sud
  [[2.17, 11.33], [1.0, 11.33], [1.0, 9.5]], // Guinée équatoriale – Gabon
  [[2.2, 16.2], [3.0, 15.8], [4.0, 15.1], [5.0, 14.7], [6.0, 14.6], [7.5, 15.5]], // Cameroun – Centrafrique
  [[7.5, 15.5], [7.8, 16.5], [8.3, 17.5], [9.5, 19.0]], // Centrafrique – Tchad
  [[2.2, 16.2], [3.45, 16.7], [3.65, 18.6]], // Congo – Centrafrique
  [[2.2, 13.3], [1.0, 14.2], [0.0, 14.4], [-1.0, 14.4], [-2.0, 14.1], [-2.4, 13.6], [-2.4, 12.4], [-3.0, 11.8], [-3.9, 11.1]], // Gabon – Congo
  [[3.65, 18.6], [2.6, 18.4], [1.6, 18.05], [0.6, 17.8], [-0.55, 17.65], [-1.1, 17.2], [-2.2, 16.3], [-3.2, 16.2], [-4.3, 15.3], [-4.55, 14.9], [-4.65, 14.2], [-4.6, 13.5], [-4.4, 12.8], [-5.0, 12.0]], // Congo – RDC, puis le Cabinda
  [[-4.4, 12.8], [-5.0, 13.05], [-5.8, 13.0], [-5.75, 12.2]], // Cabinda – RDC
  [[3.65, 18.6], [4.37, 18.6], [4.25, 19.5], [4.3, 21.2], [4.1, 22.4], [4.7, 23.4], [5.0, 25.3], [5.1, 27.45]], // Centrafrique – RDC
  [[5.1, 27.45], [6.2, 26.3], [7.5, 25.2], [8.6, 24.2], [9.5, 23.6]], // Centrafrique – Soudan du Sud
  [[5.1, 27.45], [4.4, 28.4], [3.5, 30.85], [2.3, 31.2], [1.2, 30.2], [-0.4, 29.6], [-1.4, 29.6], [-2.5, 29.0], [-3.4, 29.2], [-5.0, 29.3], [-7.0, 30.4], [-8.5, 30.7]], // l'est de la RDC
  [[-6.05, 12.3], [-5.85, 13.4], [-6.0, 16.6], [-8.1, 17.6], [-8.5, 18.5]], // RDC – Angola
];
// La forêt, de mémoire : du sud-ouest du Cameroun aux contreforts du Rift, de la lisière centrafricaine au sud du Kasaï ; la côte la borne à l'ouest.
const FORET: LatLon[] = [
  [6.2, 9.0], [5.5, 10.5], [5.0, 12.0], [4.8, 13.5], [4.4, 15.0], [4.2, 16.5], [4.2, 18.0], [4.3, 20.0], [4.2, 22.0], [3.9, 24.0], [3.4, 26.5],
  [2.6, 28.5], [1.5, 29.6], [0.0, 29.4], [-1.5, 28.8], [-3.0, 28.2], [-4.0, 26.5], [-4.8, 24.5], [-5.0, 22.5], [-4.6, 20.5], [-3.8, 19.0],
  [-3.0, 17.5], [-2.3, 16.0], [-2.4, 14.8], [-3.2, 13.8], [-4.0, 13.0], [-4.6, 12.4], [-5.2, 12.0], [-4.5, 10.5], [-2.0, 8.0], [2.0, 8.5], [4.5, 7.8], [6.2, 8.5],
];
// Les six pays de la forêt, chacun à un point de sa part de forêt : Cameroun, Guinée équatoriale, Gabon, Congo, Centrafrique, RDC.
const PAYS: [number, number][] = ([[3.2, 12.5], [1.6, 10.4], [-0.8, 11.8], [0.8, 15.6], [3.95, 17.3], [-1.0, 23.0]] as LatLon[]).map(pr);

// Un masque raster, calculé une fois : la zone de chaque demi-pixel (remplissage par lignes), et sa distance au bord (chanfrein).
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
const TERRE = aLaDemande(() => raster([TERRES.map(pr), BIOKO.map(pr)]));
const BOIS = aLaDemande(() => raster([FORET.map(pr)]));
// La carte s'efface vers ses bords : seule la région utile se dessine.
const lisse = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const fondu = (x: number, y: number) => lisse(14, 34, x) * lisse(346, 326, x) * lisse(12, 30, y) * lisse(232, 212, y);
// Les frontières, marquées une fois dans une grille de demi-unités : la forêt leur laisse un passage.
const SUR_FRONTIERE = aLaDemande(() => {
  const g = new Uint8Array(W * H);
  for (const f of FRONTIERES) {
    const q = f.map(pr);
    for (let k = 1; k < q.length; k++) {
      const [ax, ay] = q[k - 1], [bx, by] = q[k];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) * RES * 2);
      for (let s = 0; s <= n; s++) {
        const x = ax + ((bx - ax) * s) / n, y = ay + ((by - ay) * s) / n;
        for (let dj = -3; dj <= 3; dj++)
          for (let di = -3; di <= 3; di++) {
            const i = Math.floor(x * RES) + di, j = Math.floor(y * RES) + dj;
            if (i >= 0 && j >= 0 && i < W && j < H && di * di + dj * dj <= 9) g[j * W + i] = 1;
          }
      }
    }
  }
  return (x: number, y: number) => g[Math.min(H - 1, Math.max(0, Math.floor(y * RES))) * W + Math.min(W - 1, Math.max(0, Math.floor(x * RES)))] === 1;
});
// Le golfe de Guinée : la côte, du Cameroun au Congo, que longent les vagues.
const GOLFE = ([[4.4, 7.0], [4.5, 8.0], [4.0, 9.0], [2.9, 9.9], [2.0, 9.8], [1.0, 9.35], [0.4, 9.45], [-0.65, 8.7], [-1.5, 9.2], [-2.6, 10.0], [-3.4, 10.65], [-3.9, 11.1], [-4.78, 11.86], [-5.75, 12.2], [-6.05, 12.3], [-7.0, 12.8]] as LatLon[]).map(pr);
const ETIQ_X = 282, ETIQ_Y = 46;
const libre = (x: number, y: number) => !(Math.abs(x - ETIQ_X) < 34 && Math.abs(y - ETIQ_Y) < 12);

export const dessin: Dessin = (P) => {
  // Le décor : les terres, la côte en gris, les frontières en pointillé pâle.
  P.semer((x, y) => TERRE().zone(x, y) > 0 && libre(x, y), [0, 0, 360, 240], {
    d: 1.6,
    r: (x, y) => (TERRE().bord(x, y) < 1.1 ? 0.75 : 0.5),
    c: (x, y) => (TERRE().bord(x, y) < 1.1 ? "gris" : "pale"),
    proba: (x, y) => (TERRE().bord(x, y) < 1.1 ? 1 : 0.1) * fondu(x, y),
  });
  for (const f of FRONTIERES) P.trace(f.map(pr), { pas: 2.4, r: 0.6, c: "gris" });
  for (const dx of [8, 15]) P.trace(GOLFE.map(([x, y], k): [number, number] => [x - dx + 1.2 * Math.sin(k * 1.9 + dx), y + dx * 0.4]), { pas: 2.6, r: 0.55, c: "bleu" });
  // La forêt.
  P.etape("souffle");
  const bord = (x: number, y: number) => Math.min(TERRE().bord(x, y), BOIS().bord(x, y));
  P.semer((x, y) => TERRE().zone(x, y) > 0 && BOIS().zone(x, y) > 0 && !SUR_FRONTIERE()(x, y), [30, 40, 300, 200], {
    d: 1.5,
    r: (x, y) => (bord(x, y) < 1.4 ? 0.75 : 0.55 + 0.3 * P.rng()),
    c: "vert",
    proba: (x, y) => 0.3 + 0.7 * Math.exp(-bord(x, y) / 2),
    t: (x) => (0.35 * (x - 30)) / 270,
  });
  // Ses six pays, un à un.
  PAYS.forEach(([x, y], k) => {
    P.etape(k === 5 ? "carillon" : "tic");
    P.bille(x, y, 5, "rose", 0);
  });
  P.texte(ETIQ_X, ETIQ_Y, "6 pays", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// Les six pays s'allument tour à tour ; un souffle de vent passe sur la forêt.
export const vie: Vie = vies.selon(
  [(p) => p.e >= 2, vies.tour(PAYS, { v: 2, ampl: 1.5 })],
  [(p) => p.e === 1, vies.vague({ v: 70, ampl: 0.35, large: 400 })],
);
