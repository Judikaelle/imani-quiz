/* 773804a4-7b07-43ef-bb7d-89e755873f56 — Quel archipel volcanique, situé à une centaine de kilomètres des côtes africaines, est une destination touristique très prisée ? → Les îles Canaries. La côte africaine, les îles posées au large, la centaine de kilomètres qui sépare Fuerteventura du cap Juby, et au carillon le Teide, sur Tenerife, point culminant de l'Espagne. */
import { aLaDemande, dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "canariesteide";

// Projection simple : x suit la longitude × cos(28,3°), y suit −latitude ; 58 unités par degré de latitude.
const S = 58, COS = Math.cos((28.3 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon + 15.3) * COS * S, 120 - (lat - 28.3) * S];
const carte = (pts: [number, number][]) => pts.map(pt);
const KM = S / 111.2; // unités par kilomètre

// La côte africaine, de mémoire (latitude, longitude), du nord au sud, refermée à l'est hors du cadre.
const COTE: [number, number][] = [
  [30.63, -9.89], [30.0, -9.65], [29.6, -10.0], [29.38, -10.17], [29.0, -10.6], [28.75, -11.1], [28.5, -11.35], [28.2, -12.0],
  [28.05, -12.55], [27.94, -12.93], [27.7, -13.05], [27.45, -13.25], [27.17, -13.4], [26.75, -13.75], [26.4, -14.15], [26.13, -14.48],
  [25.5, -14.9], [25.5, -8], [30.63, -8],
];
const AFRIQUE = carte(COTE);
// Les sept grandes îles, de mémoire.
const ILES = [
  [[29.24, -13.47], [29.1, -13.42], [28.95, -13.53], [28.86, -13.8], [28.93, -13.87], [29.05, -13.75], [29.15, -13.58]], // Lanzarote
  [[28.75, -13.86], [28.6, -13.83], [28.45, -13.85], [28.23, -13.95], [28.15, -14.2], [28.05, -14.33], [28.07, -14.5], [28.13, -14.4], [28.2, -14.22], [28.4, -14.17], [28.55, -14.05], [28.7, -14.0]], // Fuerteventura
  [[28.17, -15.42], [28.0, -15.37], [27.85, -15.39], [27.74, -15.58], [27.82, -15.77], [28.0, -15.83], [28.13, -15.7], [28.15, -15.52]], // Grande Canarie
  [[28.58, -16.13], [28.47, -16.25], [28.3, -16.38], [28.12, -16.5], [28.0, -16.68], [28.1, -16.8], [28.25, -16.84], [28.35, -16.92], [28.39, -16.75], [28.42, -16.55], [28.52, -16.35]], // Tenerife
  Array.from({ length: 12 }, (_, k): [number, number] => [28.1 + 0.095 * Math.sin((k * Math.PI) / 6), -17.22 + 0.11 * Math.cos((k * Math.PI) / 6)]), // La Gomera
  [[28.85, -17.88], [28.8, -17.75], [28.65, -17.75], [28.45, -17.84], [28.6, -17.92], [28.75, -18.0]], // La Palma
  [[27.82, -17.92], [27.73, -17.88], [27.64, -17.98], [27.7, -18.16], [27.78, -18.07]], // El Hierro
].map((ile) => carte(ile as [number, number][]));
const FUERTEVENTURA = ILES[1];
const TEIDE = pt([28.272, -16.642]);

// Le passage le plus court entre les îles et la côte : la paire de sommets la plus proche.
const [A, B] = (() => {
  let m = Infinity, best: [[number, number], [number, number]] = [FUERTEVENTURA[0], AFRIQUE[0]];
  for (const a of FUERTEVENTURA) for (const b of AFRIQUE.slice(0, -3)) {
    const d = Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1);
    if (d < m) { m = d; best = [a, b]; }
  }
  return best;
})();
// x est comprimé par cos(28,3°) comme la longitude : la distance se lit donc directement en unités de latitude.
const ECART_KM = Math.hypot(A[0] - B[0], A[1] - B[1]) / KM;
if (ECART_KM < 85 || ECART_KM > 115) throw new Error(`canariesteide : ${ECART_KM.toFixed(0)} km entre Fuerteventura et l'Afrique sur la carte`);

// Un masque raster, calculé une fois au chargement : la zone de chaque demi-pixel (remplissage par lignes),
// et sa distance au bord le plus proche (transformée de chanfrein). Le semis ne lit plus que deux tableaux.
const RES = 2, W = 360 * RES, H = 240 * RES;
function raster(zones: (readonly [readonly (readonly [number, number])[], number])[]) {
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
// 1 l'Afrique, 2 les îles, 0 la mer.
const CARTE = aLaDemande(() => raster([[AFRIQUE, 1], ...ILES.map((ile): [[number, number][], number] => [ile, 2])]));

const dansLeCadre = (x: number, y: number) => x > 3 && x < 357 && y > 3 && y < 237;
/** Une terre : serrée le long de sa côte, clairsemée dedans, coupée au bord du cadre. */
function terre(P: Pinceau, z: number, c: Couleur, fond: number, boite: readonly [number, number, number, number], libre: (x: number, y: number) => boolean) {
  P.semer((x, y) => dansLeCadre(x, y) && CARTE().zone(x, y) === z && libre(x, y), boite, {
    d: 1.4,
    r: (x, y) => (CARTE().bord(x, y) < 1.2 ? 0.75 : 0.6),
    c,
    proba: (x, y) => fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 2.2),
    t: (x) => (0.3 * x) / 360,
  });
}
// Les îles laissent libre le sommet du Teide.
const sansTeide = (x: number, y: number) => dist(x, y, TEIDE[0], TEIDE[1] - 2) > 7;
const MILIEU: [number, number] = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];

export const dessin: Dessin = (P) => {
  // La côte africaine.
  P.etape("souffle");
  terre(P, 1, "orange", 0.22, [3, 3, 357, 237], () => true);
  // Les Canaries, au large.
  P.etape("souffle");
  terre(P, 2, "encre", 0.35, [20, 50, 280, 175], sansTeide);
  // Une centaine de kilomètres de mer entre Fuerteventura et le cap Juby.
  P.etape("goutte");
  const n = 12;
  for (let k = 0; k <= n; k++) P.point(A[0] + ((B[0] - A[0]) * k) / n, A[1] + ((B[1] - A[1]) * k) / n, k === 0 || k === n ? 1.4 : 0.95, "gris", (0.25 * k) / n);
  P.texte(MILIEU[0] + 17, MILIEU[1] - 15, "100 km", { police: "sans", gras: true, taille: 13, c: "gris" });
  // Le Teide, sur Tenerife : le plus haut sommet de toute l'Espagne.
  P.etape("carillon");
  const [tx, ty] = TEIDE;
  P.semer((x, y) => y <= ty + 3 && y >= ty - 7 && Math.abs(x - tx) <= ((y - (ty - 7)) / 10) * 6.5, [tx - 7, ty - 7, tx + 7, ty + 3], { d: 0.95, r: 0.7, c: "rose" });
  P.texte(tx, ty + 27, "Teide", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Le Teide bat doucement ; un reflet traverse la centaine de kilomètres, des îles vers l'Afrique.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") return [0, 0, 1 + 0.25 * Math.max(0, Math.sin(t * 2.2)), 1];
  if (p.c === "gris" && p.e === 3) {
    const u = (p.x - A[0]) / (B[0] - A[0] || 1) - ((t * 0.4) % 1.4) + 0.2;
    return [0, 0, 1 + 0.8 * Math.exp(-(u * u) / 0.01), 1];
  }
  return [0, 0, 1, 1];
};
