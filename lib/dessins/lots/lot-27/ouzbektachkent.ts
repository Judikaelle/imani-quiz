/* 5fc86b77-beb2-418b-aea5-226a2aa49934 — Quel pays d'Asie centrale, le plus peuplé de la région, a pour capitale Tachkent ? → L'Ouzbékistan. La carte de l'Asie centrale : ses cinq voisins s'allument un à un tout autour — aucun n'a de côte dans le cadre —, puis l'Ouzbékistan au carillon, avec Tachkent. */
import { aLaDemande, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "ouzbektachkent";

type Pts = [number, number][];
// Projection simple : x proportionnel à la longitude × cos(41°), y à −latitude. Frontières tracées de mémoire (longitude, latitude).
const KY = 18.5, KX = KY * Math.cos((41 * Math.PI) / 180);
const pr = ([lon, lat]: readonly [number, number]): [number, number] => [23 + (lon - 54) * KX, 16 + (46.4 - lat) * KY];
const rebours = (p: Pts): Pts => [...p].reverse();

// Les frontières communes, écrites une fois.
const KZ_UZ: Pts = [
  [56.0, 41.3], [56.0, 45.0], [58.6, 45.6], [59.5, 45.0], [61.0, 44.3], [62.0, 43.5], [64.0, 43.6], [65.6, 42.8], [67.0, 41.4], [68.0, 40.7],
  [68.6, 40.6], [69.1, 41.35], [69.6, 41.75], [70.3, 42.05], [70.97, 42.25],
];
const KZ_KG: Pts = [[70.97, 42.25], [71.5, 42.5], [72.8, 42.6], [73.5, 43.0], [74.6, 43.2], [77.0, 42.9], [80.0, 42.9]];
const KZ_TM: Pts = [[50.0, 42.0], [53.0, 41.85], [56.0, 41.3]];
const UZ_KG: Pts = [
  [70.97, 42.25], [71.25, 41.85], [70.75, 41.5], [71.3, 41.2], [71.9, 41.25], [72.5, 41.05], [73.15, 40.85], [72.7, 40.55], [72.1, 40.35], [71.6, 40.15],
  [70.95, 40.22],
];
const UZ_TJ: Pts = [
  [70.95, 40.22], [70.55, 40.45], [70.75, 40.75], [70.4, 40.95], [70.0, 41.0], [69.6, 40.75], [69.4, 40.3], [69.0, 40.05], [68.65, 40.05], [68.5, 39.6],
  [68.0, 39.55], [67.4, 39.55], [67.4, 39.2], [67.7, 38.9], [68.1, 38.8], [68.0, 38.45], [68.15, 38.0], [67.95, 37.6], [67.8, 37.2],
];
const UZ_AF: Pts = [[67.8, 37.2], [67.3, 37.2], [66.55, 37.35]];
const UZ_TM: Pts = [
  [66.55, 37.35], [66.5, 37.9], [65.6, 38.3], [64.6, 38.9], [64.2, 39.4], [63.3, 39.9], [62.5, 40.5], [61.9, 41.1], [61.0, 41.2], [60.4, 41.25],
  [60.2, 41.55], [60.2, 42.0], [59.4, 42.35], [58.6, 42.75], [58.0, 42.4], [57.4, 41.9], [57.0, 41.25], [56.0, 41.3],
];
const TM_AF: Pts = [[66.55, 37.35], [65.7, 37.05], [64.8, 36.6], [64.5, 36.25], [63.1, 35.85], [62.3, 35.15], [61.27, 35.6]];
const TM_IR: Pts = [[61.27, 35.6], [61.15, 36.5], [60.3, 36.65], [59.3, 37.5], [57.4, 38.2], [56.4, 38.1], [55.4, 37.95], [54.0, 37.35], [50.0, 37.35]];
const AF_TJ: Pts = [
  [67.8, 37.2], [68.3, 37.1], [68.9, 37.3], [69.45, 37.15], [70.1, 37.55], [70.25, 38.0], [70.6, 38.35], [71.1, 38.4], [71.4, 37.95], [71.55, 37.3],
  [71.45, 36.75], [72.2, 36.85], [73.4, 37.45], [74.9, 37.2],
];
const AF_PK: Pts = [[74.9, 37.2], [74.5, 37.0], [73.0, 36.85], [71.6, 36.4], [71.2, 36.0], [71.0, 34.0]];
const TJ_CN: Pts = [[74.9, 37.2], [74.8, 38.0], [73.8, 38.9], [73.5, 39.45]];
const KG_TJ: Pts = [[73.5, 39.45], [72.0, 39.35], [71.0, 39.5], [70.0, 39.6], [69.35, 39.55], [69.6, 39.95], [70.5, 40.05], [70.95, 40.22]];
const KG_CN: Pts = [[80.0, 42.0], [78.0, 41.0], [76.5, 40.4], [75.5, 40.4], [73.5, 39.45]];

const PAYS: Record<"kz" | "kg" | "tj" | "af" | "tm" | "uz", Pts> = {
  kz: [[40.0, 50.0], [80.0, 50.0], ...rebours(KZ_KG), ...rebours(KZ_UZ).slice(1), ...rebours(KZ_TM).slice(1)],
  kg: [...KZ_KG, ...KG_CN, ...KG_TJ.slice(1), ...rebours(UZ_KG).slice(1, -1)],
  tj: [...rebours(UZ_TJ), ...rebours(KG_TJ).slice(1), ...rebours(TJ_CN).slice(1), ...rebours(AF_TJ).slice(1, -1)],
  af: [...rebours(TM_AF), ...rebours(UZ_AF).slice(1), ...AF_TJ.slice(1), ...AF_PK.slice(1), [61.0, 34.0]],
  tm: [...KZ_TM, ...rebours(UZ_TM).slice(1), ...TM_AF.slice(1), ...TM_IR.slice(1)],
  uz: [...KZ_UZ, ...UZ_KG.slice(1), ...UZ_TJ.slice(1), ...UZ_AF.slice(1), ...UZ_TM.slice(1, -1)],
};
// Les voisins dans l'ordre du tour, du nord au sud-ouest ; l'Ouzbékistan est peint en dernier.
const ORDRE = ["kz", "kg", "tj", "af", "tm", "uz"] as const;
const TACHKENT = pr([69.28, 41.31]);

// Un masque des zones au demi-pixel, rempli une fois par lignes de balayage, rogné au cadre, et la distance au bord de chaque case.
const RES = 2, W = 360 * RES, H = 240 * RES;
const CADRE = [20, 12, 340, 222] as const;
function raster(zones: Pts[]) {
  const zone = new Uint8Array(W * H);
  zones.forEach((ll, z) => {
    const poly = ll.map(pr);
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
const CARTE = aLaDemande(() => raster(ORDRE.map((k) => PAYS[k])));
// La boîte de chaque pays, rognée au cadre, pour ne semer que là.
const BOITES = ORDRE.map((k) => {
  const xy = PAYS[k].map(pr);
  return [
    Math.max(CADRE[0], Math.min(...xy.map((p) => p[0]))), Math.max(CADRE[1], Math.min(...xy.map((p) => p[1]))),
    Math.min(CADRE[2], Math.max(...xy.map((p) => p[0]))), Math.min(CADRE[3], Math.max(...xy.map((p) => p[1]))),
  ] as const;
});
// Où ne pas semer : sous les deux étiquettes. La carte s'efface vers le bord du cadre, au lieu d'y tracer une frontière.
const ETIQUETTE_PAYS = pr([59.4, 43.3]);
const ETIQUETTE_VILLE: [number, number] = [TACHKENT[0] - 2, TACHKENT[1] - 17];
const libre = (x: number, y: number) =>
  !(Math.abs(x - ETIQUETTE_PAYS[0]) < 44 && Math.abs(y - ETIQUETTE_PAYS[1]) < 8) && !(x > ETIQUETTE_VILLE[0] - 58 && x < ETIQUETTE_VILLE[0] + 2 && Math.abs(y - ETIQUETTE_VILLE[1]) < 7);
const fondu = (x: number, y: number) => Math.max(0, Math.min(1, (x - CADRE[0]) / 14, (CADRE[2] - x) / 14, (y - CADRE[1]) / 14, (CADRE[3] - y) / 14));

function pays(P: Pinceau, z: number, c: Couleur, fond: number, d: number) {
  P.semer((x, y) => CARTE().zone(x, y) === z + 1 && libre(x, y), BOITES[z], {
    d,
    r: (x, y) => 0.5 + 0.35 * Math.exp(-CARTE().bord(x, y) / 1.6),
    c,
    proba: (x, y) => fondu(x, y) * (fond + (1 - fond) * Math.exp(-CARTE().bord(x, y) / 1.8)),
    t: (x) => (0.3 * (x - BOITES[z][0])) / (BOITES[z][2] - BOITES[z][0]),
  });
}
/** Les frontières, en pointillé pâle, effacées vers le bord du cadre. */
function frontieres(P: Pinceau) {
  for (const f of [KZ_UZ, KZ_KG, KZ_TM, UZ_KG, UZ_TJ, UZ_AF, UZ_TM, TM_AF, TM_IR, AF_TJ, AF_PK, TJ_CN, KG_TJ, KG_CN]) {
    const xy = f.map(pr);
    for (let k = 1; k < xy.length; k++) {
      const [x0, y0] = xy[k - 1], [x1, y1] = xy[k];
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 2));
      for (let i = 0; i < n; i++) {
        const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
        if (P.rng() < fondu(x, y)) P.point(x, y, 0.55, "gris");
      }
    }
  }
}

export const dessin: Dessin = (P) => {
  // Le décor : les frontières de la région.
  frontieres(P);
  // Les cinq voisins, un à un : Kazakhstan, Kirghizistan, Tadjikistan, Afghanistan, Turkménistan.
  for (let z = 0; z < 5; z++) {
    P.etape("tic");
    pays(P, z, "gris", 0.07, 1.8);
  }
  // L'Ouzbékistan, entouré de toutes parts, et sa capitale.
  P.etape("carillon");
  pays(P, 5, "rose", 0.3, 1.4);
  P.bille(TACHKENT[0], TACHKENT[1], 3.2, "encre", 0.2);
  P.texte(ETIQUETTE_PAYS[0], ETIQUETTE_PAYS[1] + 1, "Ouzbékistan", { police: "sans", gras: true, taille: 13, c: "rose" });
  P.texte(ETIQUETTE_VILLE[0], ETIQUETTE_VILLE[1] + 1, "Tachkent", { police: "sans", gras: true, taille: 12, c: "encre", aligne: "right" });
};

// Les voisins s'allument tour à tour autour de l'Ouzbékistan, qui respire doucement.
export const vie: Vie = (p, _i, t) => {
  if (p.e >= 1 && p.e <= 5) return [0, 0, p.e - 1 === Math.floor(t * 1.2) % 5 ? 1.55 : 1, 1];
  if (p.c === "rose") {
    const s = 0.018 * Math.sin(t * 1.6);
    return [(p.x - 180) * s, (p.y - 110) * s, 1, 1];
  }
  return [0, 0, 1, 1];
};
