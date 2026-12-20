/* 8009a2c4-8879-47ee-b5a3-1f189e4760c7 — Quel est le plus grand pays d'Afrique par la superficie ? → L'Algérie. La carte de l'Afrique : le Soudan d'avant 2011, plus vaste que tout, se fend en deux sur la frontière de 2011, et l'Algérie, désormais la plus grande, s'allume au carillon. */
import { aLaDemande, distSeg, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "algeriesoudan";

type LatLon = [number, number];
// Projection sinusoïdale (à aires vraies) : x suit (longitude − 17°) × cos de la latitude, y suit −latitude.
const K = 2.85, X0 = 180, Y0 = 28, LAT_HAUT = 37.35;
const pr = ([lat, lon]: LatLon): [number, number] => [X0 + (lon - 17) * Math.cos((lat * Math.PI) / 180) * K, Y0 + (LAT_HAUT - lat) * K];
const carte = (pts: LatLon[]) => pts.map(pr);

// L'Afrique, de mémoire, en (latitude, longitude), de Tanger vers l'est.
const AFRIQUE: LatLon[] = [
  [35.8, -5.9], [35.2, -2.9], [35.1, -2.2], [35.7, -0.6], [36.5, 1.3], [36.8, 3.0], [36.75, 5.08], [36.9, 6.9], [36.95, 8.7], [37.3, 9.8],
  [37.1, 11.0], [36.4, 10.6], [35.8, 10.65], [34.7, 10.8], [33.9, 10.1], [33.6, 10.9], [33.1, 11.5], [32.9, 13.2], [32.4, 15.1], [31.2, 16.6],
  [30.4, 18.6], [30.8, 20.0], [32.1, 20.1], [32.8, 21.6], [32.9, 22.6], [32.1, 24.0], [31.6, 25.1], [31.3, 27.2], [31.2, 29.9], [31.5, 31.8],
  [31.26, 32.3], [30.0, 32.55], [29.0, 32.7], [27.25, 33.8], [26.1, 34.3], [25.0, 34.95], [24.0, 35.5], [22.0, 36.9], [19.6, 37.2], [18.0, 38.6],
  [15.6, 39.5], [13.0, 42.6], [12.6, 43.3], [11.6, 43.1], [11.35, 43.5], [10.45, 45.0], [11.28, 49.2], [11.8, 51.2], [10.4, 51.4], [7.98, 49.8],
  [5.35, 48.5], [2.0, 45.3], [-0.4, 42.5], [-2.3, 40.9], [-4.0, 39.7], [-6.8, 39.3], [-10.3, 40.4], [-15.0, 40.7], [-17.9, 36.9], [-19.8, 34.9],
  [-22.0, 35.5], [-23.9, 35.5], [-25.05, 33.6], [-25.9, 32.6], [-28.8, 32.1], [-29.9, 31.0], [-31.6, 29.5], [-33.0, 27.9], [-34.0, 25.6], [-34.2, 22.1],
  [-34.8, 20.0], [-34.4, 18.5], [-33.9, 18.4], [-33.0, 17.95], [-30.0, 17.2], [-28.6, 16.5], [-26.6, 15.2], [-22.9, 14.5], [-20.0, 13.2], [-17.3, 11.8],
  [-15.2, 12.1], [-12.4, 13.5], [-8.8, 13.2], [-6.0, 12.3], [-4.8, 11.85], [-3.4, 10.65], [-1.5, 9.2], [-0.65, 8.7], [0.4, 9.45], [2.0, 9.8],
  [3.9, 9.5], [4.5, 8.6], [4.4, 7.0], [4.3, 6.1], [5.2, 5.1], [6.1, 4.4], [6.4, 3.4], [6.3, 1.2], [5.6, -0.2], [4.74, -2.09],
  [5.3, -4.0], [4.4, -7.5], [6.3, -10.8], [8.5, -13.2], [9.5, -13.7], [10.9, -15.0], [12.6, -16.75], [13.45, -16.6], [14.7, -17.5], [16.0, -16.5],
  [18.1, -16.0], [20.8, -17.05], [23.7, -15.9], [26.1, -14.5], [27.9, -12.9], [28.8, -11.0], [29.6, -10.0], [30.4, -9.6], [31.5, -9.8], [32.3, -9.2],
  [33.6, -7.6], [34.0, -6.8],
];
// L'Algérie : la côte, la Tunisie, la Libye, le Niger, le Mali, la Mauritanie, le Maroc.
const ALGERIE: LatLon[] = [
  [35.1, -2.2], [35.7, -0.6], [36.5, 1.3], [36.8, 3.0], [36.75, 5.08], [36.9, 6.9], [36.95, 8.7], [35.8, 8.3], [34.5, 8.25], [33.2, 7.6],
  [32.3, 8.3], [31.0, 9.3], [30.25, 9.55], [29.0, 9.9], [27.5, 9.85], [26.2, 10.1], [24.9, 10.3], [24.3, 11.0], [23.5, 11.98], [21.5, 8.9],
  [19.6, 5.8], [19.1, 4.25], [19.2, 3.3], [21.0, 1.2], [25.0, -4.8], [26.0, -6.5], [27.3, -8.67], [28.3, -8.67], [29.0, -7.6], [29.5, -6.5],
  [30.5, -5.5], [31.4, -3.7], [32.1, -1.2], [34.0, -1.75],
];
// Le Soudan d'avant 2011, en deux morceaux le long de la frontière de 2011 (d'ouest en est).
const FRONTIERE: LatLon[] = [
  [9.6, 23.4], [10.1, 24.6], [9.5, 25.9], [9.8, 27.2], [10.1, 28.2], [9.6, 29.0], [10.0, 30.5], [10.6, 31.6], [12.0, 32.5], [12.2, 32.8], [11.2, 33.2], [10.0, 34.2],
];
// Au nord : de la Libye à l'Égypte, la mer Rouge, l'Érythrée, l'Éthiopie ; puis le Tchad et la Centrafrique.
const NORD_EST: LatLon[] = [
  [22.0, 25.0], [22.0, 36.9], [19.6, 37.2], [18.0, 38.6], [17.6, 38.3], [16.6, 37.0], [15.0, 36.5], [14.3, 36.5], [12.9, 36.1], [11.7, 35.2], [10.6, 34.3],
];
const NORD_OUEST: LatLon[] = [[10.97, 22.87], [12.6, 22.4], [13.5, 22.0], [15.6, 23.0], [16.0, 23.9], [19.5, 24.0], [20.0, 24.0], [20.0, 25.0]];
// Au sud : l'Éthiopie, le Kenya, l'Ouganda, le Congo, la Centrafrique.
const SUD: LatLon[] = [
  [8.6, 34.1], [8.2, 33.2], [7.7, 33.0], [6.8, 34.6], [6.0, 35.0], [4.6, 35.9], [4.2, 34.0], [3.75, 33.2], [3.6, 32.07], [3.5, 30.85], [4.0, 29.5],
  [4.4, 28.5], [5.1, 27.45], [6.2, 26.3], [7.5, 25.2], [8.6, 24.2],
];
const SOUDAN: LatLon[] = [...NORD_EST, ...[...FRONTIERE].reverse(), ...NORD_OUEST];
const SOUDAN_DU_SUD: LatLon[] = [...SUD, ...FRONTIERE];

// Les aires, en km² (un degré ≈ 111,2 km) : la projection est à aires vraies, on les vérifie au chargement.
const aire = (pts: LatLon[]) => {
  const q = pts.map(([la, lo]): [number, number] => [(lo - 17) * Math.cos((la * Math.PI) / 180) * 111.2, la * 111.2]);
  let a = 0;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) a += q[j][0] * q[i][1] - q[i][0] * q[j][1];
  return Math.abs(a) / 2;
};
// Soudan 1 886 068 km², Soudan du Sud 619 745 km² (ensemble 2 505 813), Algérie 2 381 741 km².
const A_ALG = aire(ALGERIE), A_SOU = aire(SOUDAN), A_SUD = aire(SOUDAN_DU_SUD);
if (!(A_SOU + A_SUD > A_ALG && A_ALG > A_SOU) || Math.abs(A_ALG / 2381741 - 1) > 0.06 || Math.abs((A_SOU + A_SUD) / 2505813 - 1) > 0.06 || Math.abs(A_SOU / 1886068 - 1) > 0.08)
  throw new Error(`algeriesoudan : aires ${Math.round(A_ALG)} / ${Math.round(A_SOU)} / ${Math.round(A_SUD)}`);

const P_AFR = carte(AFRIQUE), P_ALG = carte(ALGERIE), P_SOU = carte(SOUDAN), P_SUD = carte(SOUDAN_DU_SUD), P_FR = carte(FRONTIERE);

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
// 1 : le reste de l'Afrique ; 2 : l'Algérie ; 3 : le Soudan ; 4 : le Soudan du Sud.
const CARTE = aLaDemande(() => raster([P_AFR, P_ALG, P_SOU, P_SUD]));
const boite = (pts: [number, number][]): [number, number, number, number] => [
  Math.min(...pts.map((p) => p[0])) - 1, Math.min(...pts.map((p) => p[1])) - 1, Math.max(...pts.map((p) => p[0])) + 1, Math.max(...pts.map((p) => p[1])) + 1,
];
// La distance à la frontière de 2011.
const aLaFrontiere = (x: number, y: number) => {
  let m = Infinity;
  for (let k = 1; k < P_FR.length; k++) m = Math.min(m, distSeg(x, y, P_FR[k - 1], P_FR[k]));
  return m;
};
const [ALG_X, ALG_Y] = pr([28, 2.6]);
const ETIQ_2011: [number, number] = [P_FR[0][0] - 23, P_FR[0][1] + 1];

export const dessin: Dessin = (P) => {
  // Le décor : le reste de l'Afrique, un bord gris et un dedans pâle ; les deux pays y sont en creux.
  P.semer((x, y) => CARTE().zone(x, y) === 1 && !(Math.abs(x - ETIQ_2011[0]) < 17 && Math.abs(y - ETIQ_2011[1]) < 8), boite(P_AFR), {
    d: 1.2,
    r: (x, y) => (CARTE().bord(x, y) < 1.1 ? 0.62 : 0.55),
    c: (x, y) => (CARTE().bord(x, y) < 1.1 ? "gris" : "pale"),
    proba: (x, y) => (CARTE().bord(x, y) < 1.1 ? 0.9 : 0.16),
  });
  // Le Soudan d'avant 2011 : un seul pays, le plus vaste du continent.
  P.etape("souffle");
  P.semer((x, y) => { const z = CARTE().zone(x, y); return (z === 3 || z === 4) && aLaFrontiere(x, y) > 1.9; }, boite([...P_SOU, ...P_SUD]), {
    d: 1.05,
    r: (x, y) => (CARTE().bord(x, y) < 1.2 ? 0.72 : 0.6),
    c: (x, y) => (CARTE().bord(x, y) < 1.2 ? "encre" : "gris"),
    proba: (x, y) => 0.3 + 0.7 * Math.exp(-CARTE().bord(x, y) / 1.6),
    t: (x) => (0.3 * (x - 190)) / 60,
  });
  // 2011 : il se fend, le Soudan du Sud s'en va.
  P.etape("faux");
  P.trace(P_FR, { pas: 2.2, r: 0.85, c: "rouge", t0: 0, t1: 0.35 });
  P.texte(ETIQ_2011[0], ETIQ_2011[1], "2011", { police: "sans", gras: true, taille: 13, c: "rouge" });
  // L'Algérie, désormais la plus grande.
  P.etape("carillon");
  P.semer((x, y) => CARTE().zone(x, y) === 2, boite(P_ALG), {
    d: 1.05,
    r: (x, y) => (CARTE().bord(x, y) < 1.2 ? 0.78 : 0.62),
    c: "rose",
    proba: (x, y) => 0.38 + 0.62 * Math.exp(-CARTE().bord(x, y) / 1.6),
    t: (x, y) => (0.3 * Math.hypot(x - ALG_X, y - ALG_Y)) / 40,
  });
  P.texte(ALG_X, 15, "Algérie", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Le Soudan du Sud s'écarte doucement vers le sud-est, puis revient ; l'Algérie respire.
export const vie: Vie = vies.selon(
  [(p) => p.e === 1 && CARTE().zone(p.x, p.y) === 4, (_p, _i, t) => { const s = 1.4 * (0.5 - 0.5 * Math.cos(t * 1.3)); return [0.6 * s, s, 1, 1]; }],
  [(p) => p.e === 3, vies.respire(ALG_X, ALG_Y, { ampl: 0.025, v: 1.6 })],
);
