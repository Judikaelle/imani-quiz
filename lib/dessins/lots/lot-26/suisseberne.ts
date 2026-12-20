/* 582d42d8-1ad2-4a80-8ac4-b098c1bb35f4 — Quelle ville, moins peuplée que Zurich ou Genève, fait office de capitale de la Suisse ? → Berne. La Suisse et ses lacs ; Genève puis Zurich, les deux grandes villes, en gros nuages aux deux bouts ; Berne, plus petite, s'allume au carillon entre elles, au centre : la « ville fédérale ». */
import { aLaDemande, dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "suisseberne";

// Projection simple : x suit la longitude × cos(46,8°), y suit −latitude.
const S = 92, COS = Math.cos((46.8 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon - 8.22) * COS * S, 120 - (lat - 46.8) * S];
const carte = (pts: [number, number][]) => pts.map(pt);

// La frontière, de mémoire (latitude, longitude), de la pointe de Genève vers le nord, dans le sens des aiguilles d'une montre.
const SUISSE = carte([
  [46.13, 5.96], [46.25, 5.97], [46.3, 6.1], [46.4, 6.07], [46.52, 6.1], [46.6, 6.27], [46.72, 6.43], [46.85, 6.45], [46.93, 6.62], [47.02, 6.7],
  [47.08, 6.85], [47.15, 6.95], [47.27, 6.95], [47.33, 7.05], [47.43, 6.93], [47.5, 7.0], [47.49, 7.15], [47.44, 7.3], [47.5, 7.5], [47.59, 7.6],
  [47.56, 7.8], [47.59, 8.05], [47.56, 8.25], [47.6, 8.45], [47.8, 8.6], [47.7, 8.8], [47.67, 9.0], [47.65, 9.2], [47.55, 9.48], [47.5, 9.57],
  [47.42, 9.65], [47.27, 9.53], [47.1, 9.5], [47.05, 9.6], [46.98, 9.88], [46.88, 10.15], [46.98, 10.4], [46.85, 10.48], [46.7, 10.45], [46.62, 10.45],
  [46.55, 10.3], [46.5, 10.1], [46.38, 10.15], [46.25, 10.12], [46.38, 9.95], [46.45, 9.7], [46.5, 9.45], [46.3, 9.28], [46.1, 9.1], [45.95, 9.1],
  [45.82, 9.03], [45.9, 8.88], [46.0, 8.78], [46.1, 8.7], [46.2, 8.6], [46.35, 8.55], [46.45, 8.42], [46.25, 8.15], [46.1, 8.05], [45.92, 7.87],
  [45.98, 7.65], [45.93, 7.4], [45.87, 7.17], [45.93, 7.04], [46.05, 6.95], [46.2, 6.82], [46.39, 6.8], [46.45, 6.6], [46.38, 6.3], [46.3, 6.24],
  [46.22, 6.3], [46.15, 6.18],
]);
// Trois lacs, pour se repérer : le Léman, le lac de Neuchâtel, le lac de Zurich.
const LEMAN = carte([
  [46.21, 6.15], [46.3, 6.17], [46.38, 6.24], [46.46, 6.37], [46.51, 6.53], [46.5, 6.7], [46.46, 6.85], [46.43, 6.91], [46.39, 6.93],
  [46.385, 6.86], [46.4, 6.8], [46.4, 6.59], [46.37, 6.47], [46.32, 6.33], [46.25, 6.2],
]);
const NEUCHATEL = carte([[46.78, 6.64], [46.85, 6.75], [46.92, 6.85], [47.0, 6.95], [47.02, 7.03], [46.98, 7.05], [46.9, 6.92], [46.83, 6.8], [46.77, 6.66]]);
const ZURICHSEE = carte([[47.37, 8.54], [47.3, 8.58], [47.22, 8.73], [47.2, 8.84], [47.18, 8.97], [47.2, 8.98], [47.24, 8.82], [47.28, 8.67], [47.36, 8.56]]);

// Les trois villes.
const GENEVE = pt([46.2, 6.14]), ZURICH = pt([47.37, 8.54]), BERNE = pt([46.95, 7.45]);

// Un masque raster, calculé une fois au chargement : la zone de chaque demi-pixel (remplissage par lignes),
// et sa distance au bord le plus proche (transformée de chanfrein). Le semis ne lit plus que deux tableaux.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: [readonly (readonly [number, number])[], number][]) {
  const zone = new Uint8Array(W * H);
  for (const [poly, z] of zones) {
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
        for (let i = Math.max(0, Math.ceil(xs[m] * RES - 0.5)); i < Math.min(W, Math.ceil(xs[m + 1] * RES - 0.5)); i++) zone[j * W + i] = z;
    }
  }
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
// 1 la Suisse, 2 ses lacs, 0 ailleurs (le Léman déborde sur la France : il se dessine en entier).
const CARTE = aLaDemande(() => raster([[SUISSE, 1], [LEMAN, 2], [NEUCHATEL, 2], [ZURICHSEE, 2]]));

// Les deux étiquettes, sous Berne, que la terre laisse libres.
const ETIQ1: [number, number] = [BERNE[0], BERNE[1] + 20];
const ETIQ2: [number, number] = [BERNE[0] + 4, BERNE[1] + 35];
const RAYONS: [[number, number], number][] = [[GENEVE, 9], [ZURICH, 12], [BERNE, 6]];
const libre = (x: number, y: number) => RAYONS.every(([[cx, cy], R]) => dist(x, y, cx, cy) > R + 1.5) && !(Math.abs(x - ETIQ1[0]) < 24 && Math.abs(y - ETIQ1[1]) < 8) && !(Math.abs(x - ETIQ2[0]) < 44 && Math.abs(y - ETIQ2[1]) < 7);

export const dessin: Dessin = (P) => {
  // Le décor : les lacs.
  P.semer((x, y) => CARTE().zone(x, y) === 2, [30, 15, 330, 225], { d: 1.1, r: 0.75, c: "bleu", proba: (x, y) => 0.55 + 0.45 * Math.exp(-CARTE().bord(x, y) / 1.5) });
  // La Suisse.
  P.etape("souffle");
  P.semer((x, y) => CARTE().zone(x, y) === 1 && libre(x, y), [30, 15, 330, 225], {
    d: 1.6,
    r: 0.7,
    c: "encre",
    proba: (x, y) => 0.07 + 0.93 * Math.exp(-CARTE().bord(x, y) / 2.4),
    t: (x) => (0.3 * (x - 30)) / 300,
  });
  // Genève, puis Zurich : les deux grandes villes, aux deux bouts.
  P.etape("goutte");
  P.bille(GENEVE[0], GENEVE[1], 9, "gris", 0);
  P.etape("goutte");
  P.bille(ZURICH[0], ZURICH[1], 12, "gris", 0);
  // Berne, plus petite, au milieu : la ville fédérale.
  P.etape("carillon");
  P.bille(BERNE[0], BERNE[1], 6, "rose", 0);
  P.texte(ETIQ1[0], ETIQ1[1], "Berne", { police: "sans", gras: true, taille: 16, c: "rose" });
  P.texte(ETIQ2[0], ETIQ2[1], "ville fédérale", { police: "sans", gras: false, taille: 12, c: "rose" });
};

// Berne bat doucement au centre ; les deux grandes villes respirent à peine.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose" && dist(p.x, p.y, BERNE[0], BERNE[1]) < 7) return [0, 0, 1 + 0.25 * Math.max(0, Math.sin(t * 2.4)), 1];
  if (p.c === "gris") {
    const [cx, cy] = dist(p.x, p.y, GENEVE[0], GENEVE[1]) < 10 ? GENEVE : ZURICH;
    const s = 0.04 * Math.sin(t * 1.3);
    return [(p.x - cx) * s, (p.y - cy) * s, 1, 1];
  }
  return [0, 0, 1, 1];
};
