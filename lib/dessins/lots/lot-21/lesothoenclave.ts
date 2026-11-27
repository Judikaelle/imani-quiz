/* 4db0fd3b-699a-4158-900a-4afd0d026cd8 — Quel pays africain est entièrement enclavé dans le territoire de l'Afrique du Sud ? → Le Lesotho. L'Afrique du Sud se remplit autour d'un trou ; le Lesotho, ses montagnes, s'y pose et s'élève au-dessus de son voisin, le « Royaume dans le ciel ». */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "lesothoenclave";

/**
 * Le champ d'un polygone, calculé une fois sur une grille fine (RES cases par unité) dans sa boîte :
 * `dedans` lit un masque rempli ligne à ligne, `bord` une distance au bord propagée en deux passes
 * (chanfrein) — au lieu de parcourir le polygone à chaque essai de semis.
 */
const RES = 2;
function champ(pts: readonly (readonly [number, number])[], [x0, y0, x1, y1]: readonly [number, number, number, number]) {
  const W = Math.ceil((x1 - x0) * RES) + 1, H = Math.ceil((y1 - y0) * RES) + 1;
  const masque = new Uint8Array(W * H);
  const dist = new Float32Array(W * H).fill(1e9);
  for (let j = 0; j < H; j++) {
    const y = y0 + (j + 0.5) / RES;
    const xs: number[] = [];
    for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
      const [[ax, ay], [bx, by]] = [pts[k], pts[i]];
      if (ay > y !== by > y) xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
    }
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2)
      for (let i = Math.max(0, Math.ceil((xs[q] - x0) * RES - 0.5)); i < W && x0 + (i + 0.5) / RES < xs[q + 1]; i++) masque[j * W + i] = 1;
  }
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const m = masque[j * W + i];
      if ((i > 0 && masque[j * W + i - 1] !== m) || (i < W - 1 && masque[j * W + i + 1] !== m) || (j > 0 && masque[(j - 1) * W + i] !== m) || (j < H - 1 && masque[(j + 1) * W + i] !== m)) dist[j * W + i] = 0.5;
    }
  const D = Math.SQRT2;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      let v = dist[j * W + i];
      if (i > 0) v = Math.min(v, dist[j * W + i - 1] + 1);
      if (j > 0) {
        v = Math.min(v, dist[(j - 1) * W + i] + 1);
        if (i > 0) v = Math.min(v, dist[(j - 1) * W + i - 1] + D);
        if (i < W - 1) v = Math.min(v, dist[(j - 1) * W + i + 1] + D);
      }
      dist[j * W + i] = v;
    }
  for (let j = H - 1; j >= 0; j--)
    for (let i = W - 1; i >= 0; i--) {
      let v = dist[j * W + i];
      if (i < W - 1) v = Math.min(v, dist[j * W + i + 1] + 1);
      if (j < H - 1) {
        v = Math.min(v, dist[(j + 1) * W + i] + 1);
        if (i < W - 1) v = Math.min(v, dist[(j + 1) * W + i + 1] + D);
        if (i > 0) v = Math.min(v, dist[(j + 1) * W + i - 1] + D);
      }
      dist[j * W + i] = v;
    }
  const case_ = (x: number, y: number) => {
    const i = Math.floor((x - x0) * RES), j = Math.floor((y - y0) * RES);
    return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
  };
  return {
    dedans: (x: number, y: number) => {
      const k = case_(x, y);
      return k >= 0 && masque[k] === 1;
    },
    bord: (x: number, y: number) => {
      const k = case_(x, y);
      return k < 0 ? 1e9 : dist[k] / RES;
    },
  };
}

// Projection : x suit la longitude × cos(28,5°), y l'opposé de la latitude.
const K = 16, COS = Math.cos((28.5 * Math.PI) / 180);
const pr = (lon: number, lat: number): [number, number] => [34 + (lon - 16.45) * COS * K, 16 + (-22.1 - lat) * K];
const enPx = (pts: number[][]): [number, number][] => pts.map(([lon, lat]) => pr(lon, lat));
// L'Afrique du Sud, de mémoire : la côte de l'embouchure de l'Orange à la baie de Kosi, puis les frontières
// (autour de l'Eswatini, le long du Mozambique, du Limpopo, du Botswana et de la Namibie).
const AFS = enPx([
  [16.45, -28.63], [17.1, -29.6], [17.27, -30.32], [17.9, -31.5], [18.3, -32.1], [17.9, -33.05], [18.45, -33.9], [18.47, -34.36],
  [18.8, -34.1], [18.85, -34.38], [20.0, -34.83], [22.15, -34.18], [23.05, -34.07], [24.83, -34.2], [25.6, -33.96], [26.9, -33.6],
  [27.9, -33.02], [29.55, -31.63], [30.45, -30.74], [31.03, -29.86], [32.05, -28.8], [32.4, -28.4], [32.89, -26.86],
  [32.13, -26.84], [31.95, -27.3], [31.3, -27.32], [30.8, -26.8], [30.9, -26.3], [31.3, -25.75], [31.95, -25.95], [31.98, -25.0],
  [31.55, -23.5], [31.3, -22.42], [30.4, -22.3], [29.37, -22.19], [28.0, -22.9], [27.2, -23.5], [26.8, -24.2], [26.4, -24.6],
  [25.9, -24.75], [25.5, -25.5], [25.0, -25.7], [23.5, -25.6], [22.6, -26.0], [21.7, -26.8], [20.8, -26.85], [20.0, -24.75],
  [20.0, -28.4], [19.5, -28.6], [19.0, -28.9], [18.2, -28.9], [17.4, -28.75],
]);
const LESOTHO = enPx([
  [27.0, -29.7], [27.45, -29.3], [27.85, -28.87], [28.15, -28.6], [28.65, -28.6], [29.0, -28.9], [29.4, -29.35], [29.45, -29.6],
  [29.15, -30.0], [28.7, -30.1], [28.15, -30.65], [27.75, -30.55], [27.35, -30.2], [27.05, -29.95],
]);
// De combien il s'élève, en pixels : un geste, pas une échelle.
const H = 4;
const HAUT = LESOTHO.map(([x, y]): [number, number] => [x, y - H]);
const [LX, LY] = pr(28.2, -29.6);

export const dessin: Dessin = (P) => {
  const afs = champ(AFS, [30, 14, 270, 224]), les = champ(LESOTHO, [LX - 32, LY - 32, LX + 32, LY + 32]), haut = champ(HAUT, [LX - 32, LY - 32 - H, LX + 32, LY + 32]);
  // L'Afrique du Sud, et le trou qu'elle laisse en son milieu.
  P.etape("souffle");
  P.trace(AFS, { ferme: true, pas: 1.5, r: 0.85, c: "encre", t0: 0, t1: 0.3 });
  P.semer((x, y) => afs.dedans(x, y) && !les.dedans(x, y), [30, 14, 270, 224], {
    d: 1.8,
    r: 0.65,
    c: "orange",
    proba: (x, y) => 0.22 + 0.78 * Math.exp(-Math.min(afs.bord(x, y), les.bord(x, y)) / 3),
    t: (x) => (0.35 * (x - 30)) / 240,
  });
  P.texte(...pr(21.6, -30.4), "Afrique du Sud", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Sa frontière tout autour du trou : un seul voisin.
  P.etape("goutte");
  P.trace(LESOTHO, { ferme: true, pas: 1.3, r: 0.85, c: "encre", t0: 0, t1: 0.3 });
  // Le Lesotho, ses montagnes, posé un peu plus haut que son voisin.
  P.etape("carillon");
  P.semer((x, y) => haut.dedans(x, y), [LX - 30, LY - 30 - H, LX + 30, LY + 30], {
    d: 0.95,
    r: 0.6,
    c: "rose",
    proba: (x, y) => 0.35 + 0.65 * Math.exp(-haut.bord(x, y) / 1.6),
  });
  for (const [u, v] of [[-9, 3], [1, -5], [9, 4], [-1, 10]]) {
    const [x, y] = [LX + u, LY - H + v];
    P.trace([[x - 4, y + 2.5], [x, y - 2.5], [x + 4, y + 2.5]], { pas: 0.9, r: 0.55, c: "encre" });
  }
  P.ligne(LX + 22, LY - H + 2, LX + 46, LY + 2, { pas: 2.2, r: 0.6, c: "rose" });
  P.texte(LX + 84, LY + 2, "Lesotho", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Le Lesotho monte et redescend, au-dessus de son trou.
export const vie: Vie = (p, _i, t) => (p.e === 3 ? [0, -2.2 * (0.5 - 0.5 * Math.cos(t * 1.2)), 1, 1] : [0, 0, 1, 1]);
