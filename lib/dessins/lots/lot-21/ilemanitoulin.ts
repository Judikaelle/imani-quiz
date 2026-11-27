/* d4277af2-e663-41eb-9ce6-231345a36412 — Quelle île canadienne du lac Huron, avec 2 766 km², est considérée comme la plus grande île lacustre (île située sur un lac) du monde ? → L'île Manitoulin. Des poupées russes : l'eau du lac Huron, l'île Manitoulin dedans, le lac Manitou dans l'île — qu'une loupe agrandit — et ses petites îles dans ce lac. */
import { dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "ilemanitoulin";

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

// Projection : x suit la longitude × cos(45,8°), y l'opposé de la latitude.
const K = 166, COS = Math.cos((45.8 * Math.PI) / 180);
const pr = (lon: number, lat: number): [number, number] => [28 + (lon + 83.3) * COS * K, 62 + (46.05 - lat) * K];
// L'île Manitoulin, de mémoire, d'ouest en est par la côte nord, puis retour par la côte sud.
const ILE: [number, number][] = ([
  [-83.27, 45.93], [-83.1, 45.97], [-82.9, 45.96], [-82.75, 46.0], [-82.6, 45.97], [-82.5, 45.91], [-82.45, 45.97],
  [-82.3, 46.02], [-82.15, 46.0], [-81.93, 45.98], [-81.86, 45.93], [-81.84, 45.77], [-81.78, 45.8], [-81.72, 45.86],
  [-81.6, 45.82], [-81.63, 45.72], [-81.75, 45.62], [-82.0, 45.56], [-82.15, 45.6], [-82.27, 45.67], [-82.45, 45.68],
  [-82.65, 45.73], [-82.85, 45.8], [-83.05, 45.86], [-83.2, 45.88],
] as [number, number][]).map(([lon, lat]) => pr(lon, lat));
// Le lac Manitou, dans l'est de l'île, allongé du nord-ouest au sud-est (à l'échelle de la carte).
const [LX, LY] = pr(-81.98, 45.73);
const ROT = 0.55;
const ellipse = (cx: number, cy: number, a: number, b: number) => (x: number, y: number) => {
  const [dx, dy] = [x - cx, y - cy];
  const u = dx * Math.cos(ROT) + dy * Math.sin(ROT), v = -dx * Math.sin(ROT) + dy * Math.cos(ROT);
  return (u / a) ** 2 + (v / b) ** 2 <= 1;
};
const LAC = ellipse(LX, LY, 17, 6.5);
// La loupe, et le lac agrandi dedans.
const [ZX, ZY, ZR] = [292, 168, 52];
const GRAND = ellipse(ZX, ZY, 40, 16);
// Les petites îles du lac, le long de son axe.
const ILOTS: [number, number][] = [
  [-24, 2],
  [-2, -4],
  [20, 3],
].map(([u, v]): [number, number] => [ZX + u * Math.cos(ROT) - v * Math.sin(ROT), ZY + u * Math.sin(ROT) + v * Math.cos(ROT)]);
const dansIlot = (x: number, y: number) => ILOTS.some(([a, b], k) => dist(x, y, a, b) < 4.2 + (k === 1 ? 1 : 0));

export const dessin: Dessin = (P) => {
  const ile = champ(ILE, [10, 14, 350, 226]);
  // Le lac Huron : l'eau serrée contre la côte, qui s'efface au large.
  P.etape("souffle");
  P.semer((x, y) => !ile.dedans(x, y) && ile.bord(x, y) > 2.2 && dist(x, y, ZX, ZY) > ZR + 4, [10, 14, 350, 226], {
    d: 2.3,
    r: (x, y) => 0.5 + 0.4 * Math.exp(-ile.bord(x, y) / 8),
    c: "bleu",
    proba: (x, y) => 0.85 * Math.exp(-ile.bord(x, y) / 9),
    t: (x, y) => 0.3 * Math.min(1, ile.bord(x, y) / 40),
  });
  P.texte(70, 206, "lac Huron", { police: "sans", gras: true, taille: 14, c: "bleu" });
  // L'île Manitoulin.
  P.etape("souffle");
  P.trace(ILE, { ferme: true, pas: 1.3, r: 0.8, c: "vert", t0: 0, t1: 0.3 });
  P.semer((x, y) => ile.dedans(x, y) && !LAC(x, y), [20, 50, 260, 160], {
    d: 1.5,
    r: 0.65,
    c: "vert",
    proba: (x, y) => 0.2 + 0.8 * Math.exp(-ile.bord(x, y) / 3),
    t: (x) => (0.3 * (x - 30)) / 210,
  });
  P.texte(112, 38, "Manitoulin", { police: "sans", gras: true, taille: 16, c: "encre" });
  // Le lac Manitou, dans l'île.
  P.etape("goutte");
  P.semer(LAC, [LX - 18, LY - 18, LX + 18, LY + 18], { d: 1.05, r: 0.6, c: "bleu" });
  // La loupe : la terre de l'île autour du lac.
  P.etape("goutte");
  P.cercle(LX, LY, 21, { pas: 2, r: 0.6, c: "gris" });
  for (const s of [-1, 1]) {
    // Les deux tangentes communes extérieures, du petit cercle à la loupe.
    const a = Math.atan2(ZY - LY, ZX - LX), d = dist(LX, LY, ZX, ZY), b = Math.acos((21 - ZR) / d);
    const ang = a + s * b;
    P.ligne(LX + 21 * Math.cos(ang), LY + 21 * Math.sin(ang), ZX + ZR * Math.cos(ang), ZY + ZR * Math.sin(ang), { pas: 3, r: 0.55, c: "gris" });
  }
  P.cercle(ZX, ZY, ZR, { pas: 1.5, r: 0.8, c: "gris" });
  P.semer((x, y) => dist(x, y, ZX, ZY) < ZR - 1.5 && !GRAND(x, y), [ZX - ZR, ZY - ZR, ZX + ZR, ZY + ZR], {
    d: 1.6,
    r: 0.65,
    c: "vert",
    proba: () => 0.35,
  });
  // Le lac agrandi.
  P.etape("souffle");
  P.semer((x, y) => GRAND(x, y) && !dansIlot(x, y), [ZX - 44, ZY - 44, ZX + 44, ZY + 44], {
    d: 1.5,
    r: 0.65,
    c: "bleu",
    proba: (x, y) => (GRAND(x + 2.4, y) && GRAND(x - 2.4, y) && GRAND(x, y + 2.4) && GRAND(x, y - 2.4) ? 0.8 : 1),
  });
  // Et ses petites îles, dans ce lac.
  P.etape("carillon");
  P.semer(dansIlot, [ZX - 44, ZY - 44, ZX + 44, ZY + 44], { d: 0.95, r: 0.6, c: "rose" });
};

// L'eau du lac Huron miroite d'ouest en est ; les petites îles s'allument tour à tour.
export const vie: Vie = vies.selon(
  [(p) => p.e === 6, vies.tour(ILOTS, { v: 2, ampl: 1.6 })],
  [(p) => p.e === 1, vies.vague({ v: 70, ampl: 0.5, large: 400 })],
);
