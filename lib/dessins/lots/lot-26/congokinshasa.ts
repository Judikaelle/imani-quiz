/* e459cdad-ae7d-4961-ab17-0ce62ff2c0dd — Kinshasa est la capitale de quel pays ? → république démocratique du Congo. Les deux Congos, de part et d'autre du fleuve : la petite République du Congo en gris (le piège), puis la RDC, le fleuve, et Kinshasa en rose sur sa rive. */
import { aLaDemande, distSeg, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "congokinshasa";

type LatLon = [number, number];
// Projection simple : x suit la longitude × cos 4°, y suit −latitude ; 11 unités par degré.
const K = 11, COS = Math.cos((4 * Math.PI) / 180);
const pr = ([lat, lon]: LatLon): [number, number] => [180 + (lon - 21.2) * COS * K, 118 - (lat + 4) * K];

// De mémoire, en (latitude, longitude). La frontière des deux Congos, du nord au sud : l'Oubangui, le fleuve, puis à travers terres jusqu'au Cabinda.
const FRONTIERE: LatLon[] = [
  [3.65, 18.6], [2.6, 18.4], [1.6, 18.05], [0.6, 17.8], [-0.55, 17.65], [-1.1, 17.2], [-2.2, 16.3], [-3.2, 16.2], [-4.3, 15.3], [-4.55, 14.9], [-4.65, 14.2], [-4.6, 13.5], [-4.4, 12.8],
];
// La République du Congo : le Cabinda, la côte, le Gabon, le Cameroun, la Centrafrique.
const CONGO: LatLon[] = [
  ...FRONTIERE, [-5.0, 12.0], [-4.78, 11.86], [-3.9, 11.1], [-3.0, 11.8], [-2.4, 12.4], [-2.4, 13.6], [-2.0, 14.1], [-1.0, 14.4], [0.0, 14.4], [1.0, 14.2],
  [2.2, 13.3], [2.15, 14.5], [2.2, 16.2], [3.45, 16.7],
];
// La RDC : la Centrafrique, le Soudan du Sud, l'Ouganda, les Grands Lacs, la Zambie, l'Angola, sa côte, le Cabinda.
const RDC: LatLon[] = [
  [4.37, 18.6], [4.25, 19.5], [4.3, 21.2], [4.1, 22.4], [4.7, 23.4], [5.0, 25.3], [5.1, 27.45], [4.4, 28.4], [3.5, 30.85], [2.3, 31.2], [1.2, 30.2],
  [-0.4, 29.6], [-1.4, 29.6], [-2.5, 29.0], [-3.4, 29.2], [-5.0, 29.3], [-7.0, 30.4], [-8.3, 30.7], [-8.6, 28.9], [-9.6, 28.4], [-11.0, 28.4],
  [-12.3, 29.5], [-13.4, 29.6], [-12.5, 28.3], [-12.2, 27.4], [-11.7, 26.5], [-11.2, 25.3], [-11.0, 24.0], [-10.9, 22.3], [-7.2, 21.8], [-7.0, 20.4],
  [-8.0, 19.3], [-8.1, 17.6], [-6.0, 16.6], [-5.85, 13.4], [-6.05, 12.3], [-5.75, 12.2], [-5.8, 13.0], [-5.0, 13.05], ...[...FRONTIERE].reverse(),
];
// Le fleuve Congo, de l'embouchure à Kisangani, puis vers le sud.
const FLEUVE: LatLon[] = [
  [-6.05, 12.3], [-5.9, 12.9], [-5.82, 13.45], [-5.5, 13.6], [-4.95, 14.13], [-4.8, 14.7], [-4.3, 15.3], [-3.2, 16.2], [-2.2, 16.3], [-1.1, 17.2],
  [-0.55, 17.65], [0.05, 18.26], [1.0, 19.3], [1.6, 20.2], [2.15, 21.5], [2.2, 22.5], [1.24, 23.6], [0.52, 25.2], [-0.35, 25.5], [-2.95, 25.9],
  [-4.45, 26.65], [-5.4, 27.0],
];
// La côte atlantique, des deux Congos.
const COTE: LatLon[] = [[-3.9, 11.1], [-4.78, 11.86], [-5.0, 12.0], [-5.75, 12.2], [-6.05, 12.3], [-6.5, 12.5]];

// La RDC fait 2 345 410 km² : le contour de mémoire doit en approcher (un degré ≈ 111,2 km).
const aire = (pts: LatLon[]) => {
  const q = pts.map(([la, lo]): [number, number] => [lo * Math.cos((la * Math.PI) / 180) * 111.2, la * 111.2]);
  let a = 0;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) a += q[j][0] * q[i][1] - q[i][0] * q[j][1];
  return Math.abs(a) / 2;
};
if (Math.abs(aire(RDC) / 2345410 - 1) > 0.08 || Math.abs(aire(CONGO) / 342000 - 1) > 0.15) throw new Error(`congokinshasa : aires ${Math.round(aire(RDC))} / ${Math.round(aire(CONGO))}`);

const P_CG = CONGO.map(pr), P_RDC = RDC.map(pr), P_FL = FLEUVE.map(pr), P_COTE = COTE.map(pr);
const [KX, KY] = pr([-4.32, 15.31]);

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
// 1 : la République du Congo ; 2 : la RDC.
const CARTE = aLaDemande(() => raster([P_CG, P_RDC]));
const boite = (pts: [number, number][]): [number, number, number, number] => [
  Math.min(...pts.map((p) => p[0])) - 1, Math.min(...pts.map((p) => p[1])) - 1, Math.max(...pts.map((p) => p[0])) + 1, Math.max(...pts.map((p) => p[1])) + 1,
];
// Les deux étiquettes, et la place qu'on leur laisse.
const RDC_X = 200, RDC_Y = 150, KIN_X = 104, KIN_Y = 152;
const libre = (x: number, y: number) => !(Math.abs(x - RDC_X) < 24 && Math.abs(y - RDC_Y) < 12) && !(Math.abs(x - KIN_X) < 40 && Math.abs(y - KIN_Y) < 10);
// Le lit du fleuve, marqué une fois dans une grille de demi-unités (1,6 unité de part et d'autre) : les pays lui laissent sa place.
const LIT = aLaDemande(() => {
  const g = new Uint8Array(W * H);
  for (let k = 1; k < P_FL.length; k++) {
    const [ax, ay] = P_FL[k - 1], [bx, by] = P_FL[k];
    for (let j = Math.max(0, Math.floor((Math.min(ay, by) - 2) * RES)); j <= Math.min(H - 1, Math.ceil((Math.max(ay, by) + 2) * RES)); j++)
      for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - 2) * RES)); i <= Math.min(W - 1, Math.ceil((Math.max(ax, bx) + 2) * RES)); i++)
        if (distSeg((i + 0.5) / RES, (j + 0.5) / RES, [ax, ay], [bx, by]) <= 1.6) g[j * W + i] = 1;
  }
  return (x: number, y: number) => g[Math.min(H - 1, Math.max(0, Math.floor(y * RES))) * W + Math.min(W - 1, Math.max(0, Math.floor(x * RES)))] === 1;
});

export const dessin: Dessin = (P) => {
  // Le décor : l'Atlantique, deux lignes de vagues le long de la côte.
  for (const dx of [7, 14]) P.trace(P_COTE.map(([x, y], k): [number, number] => [x - dx + 1.2 * Math.sin(k * 1.9 + dx), y]), { pas: 2.6, r: 0.55, c: "bleu" });
  // La République du Congo, l'autre Congo : la petite.
  P.etape("faux");
  P.semer((x, y) => CARTE().zone(x, y) === 1 && !LIT()(x, y), boite(P_CG), {
    d: 1.3,
    r: (x, y) => (CARTE().bord(x, y) < 1.1 ? 0.65 : 0.55),
    c: (x, y) => (CARTE().bord(x, y) < 1.1 ? "gris" : "pale"),
    proba: (x, y) => (CARTE().bord(x, y) < 1.1 ? 0.95 : 0.4),
  });
  // La RDC, la grande.
  P.etape("souffle");
  P.semer((x, y) => CARTE().zone(x, y) === 2 && !LIT()(x, y) && libre(x, y), boite(P_RDC), {
    d: 1.35,
    r: (x, y) => (CARTE().bord(x, y) < 1.2 ? 0.75 : 0.62),
    c: (x, y) => (CARTE().bord(x, y) < 1.2 ? "encre" : "gris"),
    proba: (x, y) => 0.22 + 0.78 * Math.exp(-CARTE().bord(x, y) / 1.8),
    t: (x) => (0.3 * (x - 90)) / 200,
  });
  P.texte(RDC_X, RDC_Y, "RDC", { police: "sans", gras: true, taille: 20, c: "encre" });
  // Le fleuve, qui les sépare avant de traverser la RDC.
  P.etape("goutte");
  P.trace(P_FL, { pas: 1.3, r: 0.85, c: "bleu", t0: 0.3, t1: 0 });
  // Kinshasa, sur la rive de la RDC.
  P.etape("carillon");
  P.bille(KX, KY + 1.5, 5, "rose", 0);
  P.ligne(KX - 4, KY + 8, KIN_X + 14, KIN_Y - 8, { pas: 2.2, r: 0.7, c: "rose", t0: 0.05, t1: 0.15 });
  P.texte(KIN_X, KIN_Y, "Kinshasa", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// L'eau descend le fleuve vers la mer ; Kinshasa bat sur sa rive.
const OUEST = Math.min(...P_FL.map((p) => p[0])), EST = Math.max(...P_FL.map((p) => p[0]));
export const vie: Vie = (p, _i, t) => {
  if (p.e === 3) {
    const front = EST + 30 - ((t * 55) % (EST - OUEST + 60));
    const u = p.x - front;
    return [0, 0, 1 + 0.7 * Math.exp(-(u * u) / 200), 1];
  }
  if (p.e === 4 && Math.hypot(p.x - KX, p.y - KY - 1.5) <= 5.5) return [0, 0, 1 + 0.25 * Math.max(0, Math.sin(t * 2.4)), 1];
  return [0, 0, 1, 1];
};
