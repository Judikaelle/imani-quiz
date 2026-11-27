/* 3b999a28-add3-444f-9d25-9029849308fc — Quelle capitale du continent américain est construite à haute altitude, sur un ancien lac drainé à partir de l'époque coloniale, et compte parmi les zones urbaines les plus peuplées du monde ? → Mexico. À gauche, le lac Texcoco et l'îlot de Tenochtitlan ; à droite, le même rivage, asséché, sous la ville qui le couvre en partant de l'îlot. */
import { dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "mexicotexcoco";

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

// Le rivage du lac, une forme libre allongée du nord au sud, centrée en (0, 0).
const RIVE: [number, number][] = Array.from({ length: 48 }, (_, k): [number, number] => {
  const a = (k / 48) * 2 * Math.PI;
  const r = 1 + 0.12 * Math.sin(3 * a + 0.6) + 0.07 * Math.cos(5 * a + 1.3);
  return [56 * r * Math.cos(a), 78 * r * Math.sin(a)];
});
const ICI = (cx: number, cy: number): [number, number][] => RIVE.map(([x, y]) => [cx + x, cy + y]);
const [GX, DX, CY] = [86, 274, 108];
// L'îlot, à l'ouest du lac.
const IX = -22, IY = 8, IR = 10;
const ilot = (cx: number) => (x: number, y: number) => dist(x, y, cx + IX, CY + IY) < IR * (1 + 0.15 * Math.sin(3 * Math.atan2(y - CY - IY, x - cx - IX)));

export const dessin: Dessin = (P) => {
  // Le décor : le rivage d'origine, de part et d'autre.
  P.trace(ICI(GX, CY), { ferme: true, pas: 3, r: 0.6, c: "pale" });
  P.trace(ICI(DX, CY), { ferme: true, pas: 3, r: 0.6, c: "pale" });
  // Le lac Texcoco.
  P.etape("souffle");
  const BTE = [GX - 70, CY - 95, GX + 70, CY + 95] as const, lac = champ(ICI(GX, CY), BTE);
  P.semer(lac.dedans, BTE, { d: 1.7, r: 0.7, c: "bleu", proba: (x, y) => 0.22 + 0.78 * Math.exp(-lac.bord(x, y) / 5) });
  P.texte(GX, 214, "lac Texcoco", { police: "sans", gras: true, taille: 14, c: "bleu" });
  // Tenochtitlan, sur son îlot, et son temple.
  P.etape("goutte");
  P.semer(ilot(GX), [GX + IX - 13, CY + IY - 13, GX + IX + 13, CY + IY + 13], { d: 1.1, r: 0.65, c: "encre", proba: () => 0.5 });
  for (let k = 0; k < 3; k++) P.ligne(GX + IX - 6 + k * 2, CY + IY + 2 - k * 3, GX + IX + 6 - k * 2, CY + IY + 2 - k * 3, { pas: 1, r: 0.75, c: "encre" });
  // L'eau se retire : la flèche du temps.
  P.etape("goutte");
  P.ligne(158, CY, 200, CY, { pas: 2.4, r: 0.8, c: "gris" });
  for (const s of [-1, 1]) P.ligne(200, CY, 193, CY + s * 6, { pas: 1.6, r: 0.8, c: "gris" });
  // Le lit asséché, que la ville couvre en partant de l'îlot, jusqu'au-delà de l'ancienne rive.
  P.etape("souffle");
  P.trace(ICI(DX, CY), { ferme: true, pas: 2.4, r: 0.75, c: "bleu", t0: 0, t1: 0.1 });
  const forme = (x: number, y: number) => {
    const [u, v] = [(x - DX) / 62, (y - CY) / 86];
    return u * u + v * v < 1;
  };
  const ilotD = ilot(DX);
  P.semer((x, y) => forme(x, y) && ((x - DX + 400) % 9 < 6) && ((y - CY + 400) % 9 < 6) && !ilotD(x, y), [DX - 64, CY - 88, DX + 64, CY + 88], {
    d: 1.6,
    r: 0.7,
    c: "gris",
    proba: (x, y) => 0.95 - 0.55 * ((x - DX) ** 2 / 62 ** 2 + (y - CY) ** 2 / 86 ** 2),
    t: (x, y) => (0.4 * dist(x, y, DX + IX, CY + IY)) / 100,
  });
  // Mexico, là où était l'îlot.
  P.etape("carillon");
  P.semer(ilot(DX), [DX + IX - 13, CY + IY - 13, DX + IX + 13, CY + IY + 13], { d: 1, r: 0.7, c: "rose" });
  P.texte(DX, 214, "Mexico", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// L'eau du lac ondule ; la ville, elle, s'enfonce doucement, et l'ancien rivage reste en place.
export const vie: Vie = vies.selon(
  [(p) => p.e === 1, vies.vague({ v: 50, ampl: 0.6, large: 200, axe: "y" })],
  [(p) => p.e >= 4 && p.c !== "bleu", (_p, _i, t) => [0, 1.6 * (0.5 - 0.5 * Math.cos(t * 0.9)), 1, 1]],
);
