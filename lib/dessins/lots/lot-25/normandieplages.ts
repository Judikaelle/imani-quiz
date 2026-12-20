/* c978adc6-e04d-4920-871c-f2c22185a5e9 — Quel événement du 6 juin 1944 a marqué le début de la libération de la France continentale, occupée par l'Allemagne nazie ? → Le débarquement de Normandie. La côte normande, du Cotentin à l'Orne : venues de la mer, les flèches de la flotte touchent l'une après l'autre les cinq plages, d'ouest en est — Utah, Omaha, Gold, Juno et Sword, au carillon. */
import { aLaDemande, distSeg, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pinceau } from "@/lib/dessins/planche";
export const nom = "normandieplages";

// Projection simple : x suit la longitude × cos(49,4°), y suit −latitude ; 230 unités par degré de latitude.
const K = 230, COS = Math.cos((49.4 * Math.PI) / 180);
const pr = ([lat, lon]: readonly [number, number]): [number, number] => [20 + (lon + 2) * COS * K, 16 + (49.77 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(pr);

// La terre normande, de mémoire (latitude, longitude) : la côte ouest du Cotentin, la Hague, Cherbourg, Barfleur,
// la côte est jusqu'à la baie des Veys, puis le Calvados jusqu'à l'Orne et Honfleur ; refermée au sud, hors du cadre.
const NORMANDIE: [number, number][] = [
  [48.8, -1.58], [49.05, -1.6], [49.18, -1.62], [49.33, -1.71], [49.37, -1.79], [49.48, -1.84], [49.53, -1.89], [49.56, -1.85], [49.63, -1.86],
  [49.68, -1.94], [49.72, -1.94], [49.71, -1.83], [49.67, -1.69], [49.65, -1.62], [49.66, -1.55], [49.69, -1.47], [49.68, -1.33], [49.7, -1.27],
  [49.61, -1.23], [49.59, -1.26], [49.51, -1.29], [49.46, -1.24], [49.415, -1.18], [49.39, -1.16], [49.36, -1.13], [49.32, -1.12], [49.36, -1.07],
  [49.39, -1.05], [49.397, -0.99], [49.38, -0.9], [49.37, -0.87], [49.36, -0.84], [49.35, -0.75], [49.34, -0.62], [49.34, -0.52], [49.335, -0.46],
  [49.33, -0.39], [49.32, -0.35], [49.3, -0.32], [49.29, -0.25], [49.27, -0.22], [49.28, -0.2], [49.29, -0.12], [49.3, -0.07], [49.32, 0.0],
  [49.36, 0.07], [49.42, 0.23], [49.42, 0.6], [48.8, 0.6],
];
// Le pays de Caux, sur l'autre rive de l'estuaire de la Seine : le cap de la Hève, au bord du cadre.
const CAUX: [number, number][] = [[49.47, 0.6], [49.47, 0.12], [49.5, 0.07], [49.6, 0.13], [49.71, 0.2], [49.85, 0.6]];

// Les cinq plages, d'ouest en est : Utah, Omaha, Gold, Juno, Sword (début et fin de chacune).
const PLAGES = ([
  [[49.44, -1.22], [49.39, -1.16]],
  [[49.38, -0.9], [49.36, -0.82]],
  [[49.34, -0.6], [49.34, -0.525]],
  [[49.335, -0.455], [49.33, -0.39]],
  [[49.3, -0.32], [49.285, -0.25]],
] as [number, number][][]).map(carte);
// La flotte vient du nord, de la Manche : chaque flèche part du large et vise sa plage.
const LARGE: [number, number] = [205, -90];

// Un masque raster, calculé une fois : la zone de chaque demi-pixel (remplissage par lignes de balayage),
// et sa distance au changement de zone le plus proche (transformée de chanfrein).
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: [[number, number][], number][]) {
  const zone = new Uint8Array(W * H);
  zones.forEach(([poly, z]) => {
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
// 1 la terre ; 0 la mer.
const CARTE = aLaDemande(() => raster([
  [carte(NORMANDIE), 1],
  [carte(CAUX), 1],
]));
// Chaque plage touche la côte.

// La terre s'efface vers le sud et vers l'est : seule la côte compte.
const fondu = (x: number, y: number) => Math.max(0, Math.min(1, (232 - y) / 60)) * Math.max(0, Math.min(1, (352 - x) / 20));

/** Une flèche de la flotte, du large jusqu'au bord de sa plage. */
function fleche(P: Pinceau, [bx, by]: [number, number]) {
  const [ax, ay] = LARGE;
  const L = Math.hypot(bx - ax, by - ay);
  const [ux, uy] = [(bx - ax) / L, (by - ay) / L];
  // La pointe s'arrête à 7 unités de la plage ; la flèche commence dans le cadre, à y = 20.
  const [px, py] = [bx - ux * 7, by - uy * 7];
  const k0 = (20 - ay) / uy;
  P.ligne(ax + ux * k0, 20, px, py, { pas: 2.6, r: 0.85, c: "indigo", t0: 0, t1: 0.18 });
  for (const s of [-1, 1]) {
    const [cx, cy] = [Math.cos(0.5) * -ux - s * Math.sin(0.5) * -uy, s * Math.sin(0.5) * -ux + Math.cos(0.5) * -uy];
    P.ligne(px, py, px + cx * 7, py + cy * 7, { pas: 1.6, r: 0.85, c: "indigo", t0: 0.18, t1: 0.22 });
  }
}

/** Une plage : un trait épais, rose, le long de la côte. */
function plage(P: Pinceau, [a, b]: [number, number][]) {
  P.semer((x, y) => distSeg(x, y, a, b) <= 2.4, [Math.min(a[0], b[0]) - 3, Math.min(a[1], b[1]) - 3, Math.max(a[0], b[0]) + 3, Math.max(a[1], b[1]) + 3], {
    d: 0.95,
    r: 0.75,
    c: "rose",
    t: (x) => 0.22 + (0.12 * (x - a[0])) / (b[0] - a[0] || 1),
  });
}

export const dessin: Dessin = (P) => {
  for (const [a, b] of PLAGES) if (CARTE().bord(...a) > 3 || CARTE().bord(...b) > 3) throw new Error("normandieplages : une plage est loin de la côte");
  // Le décor : la terre normande, sa côte serrée ; et la Manche.
  P.semer((x, y) => CARTE().zone(x, y) === 1, [4, 4, 356, 236], {
    d: 1.6,
    r: (x, y) => (CARTE().bord(x, y) < 2 ? 0.75 : 0.6),
    c: (x, y) => (CARTE().bord(x, y) < 2 ? "gris" : "pale"),
    proba: (x, y) => (0.14 + 0.86 * Math.exp(-CARTE().bord(x, y) / 1.8)) * fondu(x, y),
  });
  P.texte(318, 46, "Manche", { police: "sans", taille: 13, c: "gris" });
  // Les cinq plages, d'ouest en est ; Sword, la dernière, au carillon.
  PLAGES.forEach((pl, k) => {
    P.etape(k === PLAGES.length - 1 ? "carillon" : "goutte");
    const [a, b] = pl;
    fleche(P, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    plage(P, pl);
    if (k === PLAGES.length - 1) P.texte(232, 178, "Normandie", { police: "sans", gras: true, taille: 18, c: "rose" });
  });
};

// Les plages s'allument tour à tour, d'ouest en est ; sur les flèches, une vague descend vers la côte.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") {
    const u = (t * 0.9) % 5;
    const k = Math.floor(u);
    return [0, 0, k === p.e - 1 ? 1 + 0.5 * Math.sin(Math.PI * (u - k)) : 1, 1];
  }
  if (p.c === "indigo") {
    const w = 10 + ((t * 45) % 130);
    return [0, 0, 1 + 0.6 * Math.exp(-((p.y - w) ** 2) / 50), 1];
  }
  return [0, 0, 1, 1];
};
