/* f8e96611-e335-4986-84db-b1c507839493 — Située à environ 54°48' de latitude sud, quelle ville argentine est généralement considérée comme la ville la plus australe du monde ? → Ushuaia. Le canal Beagle, en schéma : Puerto Williams, un peu plus au sud sur l'île Navarino, n'a que deux points de mille habitants ; Ushuaia, en face, en allume quatre-vingts. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "ushuaiabeagle";

// Projection simple : x suit la longitude × cos 54,9°, y suit −latitude ; 200 unités par degré de latitude.
type LL = readonly (readonly [number, number])[];
const K = 200, COS = Math.cos((54.9 * Math.PI) / 180);
const pr = ([lat, lon]: readonly [number, number]): [number, number] => [12 + (lon + 69.6) * COS * K, 20 + (-54.45 - lat) * K];
const geo = (pts: LL) => pts.map(pr);

// Un schéma du canal Beagle, de mémoire, par ses deux rives (latitude, longitude) : la Grande Île de la Terre de Feu
// au nord, les îles Hoste et Navarino au sud, le canal Murray omis. Les rives sont approchées ; les deux villes sont justes.
const RIVE_NORD: LL = [
  [-54.87, -69.7], [-54.87, -69.0], [-54.85, -68.6], [-54.83, -68.36], [-54.8, -68.33], [-54.81, -68.27], [-54.84, -68.2], [-54.87, -67.8],
  [-54.88, -67.55], [-54.9, -67.2], [-54.93, -66.95], [-55.02, -66.3],
];
const RIVE_SUD: LL = [
  [-54.93, -69.7], [-54.94, -68.9], [-54.96, -68.5], [-54.95, -68.1], [-54.94, -67.85], [-54.93, -67.62], [-54.94, -67.4], [-54.96, -67.2],
  [-55.0, -67.05], [-55.08, -66.98], [-55.2, -67.05], [-55.6, -67.12],
];
const TERRE_DE_FEU = geo([[-54.2, -69.7], ...RIVE_NORD, [-54.2, -66.3]]);
const ILES_DU_SUD = geo([...RIVE_SUD, [-55.6, -69.7]]);
// Les deux villes.
const USHUAIA = pr([-54.8, -68.3]), PUERTO_WILLIAMS = pr([-54.93, -67.62]);
// Ushuaia : plus de 80 000 habitants, un point par millier, posés au-dessus de la ville, sur la terre.
const VILLE: [number, number] = [USHUAIA[0], USHUAIA[1] - 30];
const N_USHUAIA = 80, N_WILLIAMS = 2;

// Un masque raster, calculé une fois : la zone de chaque demi-pixel (0 la mer, 1 la terre), et la distance à la côte.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(polys: (readonly (readonly [number, number])[])[]) {
  const zone = new Uint8Array(W * H);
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
        for (let i = Math.max(0, Math.ceil(xs[m] * RES - 0.5)); i < Math.min(W, Math.ceil(xs[m + 1] * RES - 0.5)); i++) zone[j * W + i] = 1;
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
const CARTE = aLaDemande(() => raster([TERRE_DE_FEU, ILES_DU_SUD]));
const dansLeCadre = (x: number, y: number) => x > 4 && x < 356 && y > 4 && y < 236;

// Les étiquettes, que la terre laisse libres.
const LIBRES: [number, number, number, number][] = [
  [VILLE[0] - 40, VILLE[1] - 44, VILLE[0] + 40, VILLE[1] - 26],
  [PUERTO_WILLIAMS[0] - 62, PUERTO_WILLIAMS[1] + 14, PUERTO_WILLIAMS[0] + 62, PUERTO_WILLIAMS[1] + 32],
];
const libre = (x: number, y: number) =>
  !LIBRES.some(([a, b, c, d]) => x > a && x < c && y > b && y < d) && Math.hypot(x - PUERTO_WILLIAMS[0], y - PUERTO_WILLIAMS[1] - 6) > 6;

/** La terre : serrée le long de la côte, clairsemée dedans. */
function terre(P: Pinceau, c: Couleur) {
  P.semer((x, y) => dansLeCadre(x, y) && CARTE().zone(x, y) === 1 && libre(x, y), [4, 4, 356, 236], {
    d: 1.8,
    r: (x, y) => (CARTE().bord(x, y) < 1.8 ? 0.8 : 0.6),
    c: (x, y) => (CARTE().bord(x, y) < 1.8 ? "gris" : c),
    proba: (x, y) => 0.22 + 0.78 * Math.exp(-CARTE().bord(x, y) / 2.5),
    t: (x) => (0.35 * x) / 360,
  });
}

export const dessin: Dessin = (P) => {
  // Le décor : les îles, et le canal Beagle entre elles.
  terre(P, "pale");
  P.semer((x, y) => dansLeCadre(x, y) && CARTE().zone(x, y) === 0, [4, 60, 356, 236], {
    d: 2.6,
    r: 0.65,
    c: "bleu",
    proba: (x, y) => 0.35 + 0.65 * Math.exp(-CARTE().bord(x, y) / 3),
    t: (x) => (0.35 * x) / 360,
  });
  // Puerto Williams, un peu plus au sud : deux milliers d'habitants.
  P.etape("goutte");
  for (let k = 0; k < N_WILLIAMS; k++) P.point(PUERTO_WILLIAMS[0] - 2.5 + 5 * k, PUERTO_WILLIAMS[1] + 6, 1.5, "encre", 0.1 * k);
  P.texte(PUERTO_WILLIAMS[0], PUERTO_WILLIAMS[1] + 23, "Puerto Williams", { police: "sans", gras: true, taille: 13, c: "encre" });
  // Ushuaia, en face : quatre-vingts milliers.
  P.etape("carillon");
  P.spirale(VILLE[0], VILLE[1], N_USHUAIA, { ecart: 2.6, r: 1.4, c: "rose", t0: 0, t1: 0.6 });
  P.texte(VILLE[0], VILLE[1] - 35, "Ushuaia", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Les lumières des deux villes clignotent, une à une, sans bouger.
export const vie: Vie = (p, i, t) => {
  if (p.e === 0) return [0, 0, 1, 1];
  const phase = Math.sin(i * 12.9898) * 43758.5453;
  const u = Math.sin(t * 1.8 + (phase - Math.floor(phase)) * 6.283);
  return [0, 0, 1 + 0.35 * Math.max(0, u), 1];
};
