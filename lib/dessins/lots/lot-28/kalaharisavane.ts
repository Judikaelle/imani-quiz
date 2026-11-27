/* 9f0eeb3f-b59c-4483-a177-461ae60cb7a1 — Quel désert semi-aride, qui couvre une large partie du Botswana et s'étend vers la Namibie et l'Afrique du Sud sur environ 900 000 km², abrite malgré son aridité une savane arbustive et une faune abondante ? → Le Kalahari. L'Afrique australe : le sable du Kalahari s'étale sur le Botswana et déborde chez ses voisins, puis s'y sèment herbes et buissons ; au carillon, son nom et son contour. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "kalaharisavane";

/**
 * Le champ d'un polygone, calculé une fois sur une grille de demi-unités : `dedans` lit un masque
 * rempli par lignes de balayage, `bord` une distance au bord propagée en deux passes (chanfrein).
 */
const RES = 2;
function champ(pts: readonly (readonly [number, number])[]) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs)) - 2, y0 = Math.floor(Math.min(...ys)) - 2;
  const x1 = Math.ceil(Math.max(...xs)) + 2, y1 = Math.ceil(Math.max(...ys)) + 2;
  const W = (x1 - x0) * RES, H = (y1 - y0) * RES;
  const masque = new Uint8Array(W * H);
  const dist = new Float32Array(W * H).fill(1e9);
  for (let j = 0; j < H; j++) {
    const y = y0 + (j + 0.5) / RES;
    const coupes: number[] = [];
    for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
      const [[ax, ay], [bx, by]] = [pts[k], pts[i]];
      if (ay > y !== by > y) coupes.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
    }
    coupes.sort((a, b) => a - b);
    for (let q = 0; q + 1 < coupes.length; q += 2)
      for (let i = Math.max(0, Math.ceil((coupes[q] - x0) * RES - 0.5)); i < W && x0 + (i + 0.5) / RES < coupes[q + 1]; i++) masque[j * W + i] = 1;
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
    boite: [x0, y0, x1, y1] as [number, number, number, number],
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

// Projection simple : x suit la longitude × cos 23,5°, y suit −latitude ; 15 unités par degré.
const K = 15, COS = Math.cos((23.5 * Math.PI) / 180);
const pr = (lon: number, lat: number): [number, number] => [36 + (lon - 11.5) * K * COS, 18 + (-17 - lat) * K];
const carte = (pts: [number, number][]) => pts.map(([lon, lat]) => pr(lon, lat));

// De mémoire, en (longitude, latitude). Le Botswana : le 20e méridien, le 22e parallèle, le 21e méridien,
// la bande de Caprivi, Kazungula, le Zimbabwe, le Limpopo, le Molopo.
const BOTSWANA = carte([
  [20.0, -24.75], [20.0, -22.0], [21.0, -22.0], [21.0, -18.3], [23.3, -18.0], [24.2, -17.5], [25.26, -17.8], [25.63, -18.53], [26.2, -19.6], [27.3, -20.4],
  [27.7, -20.5], [27.9, -21.0], [28.0, -21.6], [29.0, -22.0], [29.37, -22.19], [28.0, -22.9], [27.2, -23.5], [26.8, -24.2], [26.4, -24.6], [25.9, -24.75],
  [25.6, -25.65], [25.0, -25.7], [23.5, -25.6], [22.6, -26.0], [21.7, -26.8], [20.8, -26.85],
]);
// Le désert : l'ouest et le centre du Botswana, l'est de la Namibie, le nord de la province du Cap — une forme, pas un relevé.
const KALAHARI = carte([
  [17.5, -19.3], [20.4, -18.3], [22.5, -19.4], [24.4, -18.9], [26.0, -19.8], [26.9, -21.4], [27.1, -23.3], [26.0, -25.1], [24.6, -27.0], [23.1, -28.4],
  [20.9, -28.8], [19.3, -28.4], [18.3, -26.7], [17.3, -24.0], [16.9, -21.4],
]);
// La côte atlantique, de l'embouchure du Kunene à celle de l'Orange : Walvis Bay, Lüderitz.
const COTE = carte([[11.75, -17.25], [12.5, -18.5], [13.4, -20.3], [14.4, -22.3], [14.5, -22.95], [14.6, -24.5], [15.1, -26.4], [15.15, -26.65], [15.7, -27.5], [16.45, -28.63], [17.0, -29.6], [17.3, -30.2]]);
// Les frontières voisines : l'Angola et la Zambie au nord, l'Orange et le 20e méridien au sud.
const NORD = carte([[11.75, -17.25], [13.0, -17.4], [18.5, -17.4], [20.0, -17.9], [21.0, -18.3]]);
const ORANGE = carte([[16.45, -28.63], [17.5, -28.75], [18.5, -28.9], [19.5, -28.5], [20.0, -28.4], [20.0, -24.75]]);

// À la même échelle que le Botswana (581 730 km²), le désert doit faire ses 900 000 km² : 1,55 fois plus.
const aire = (pts: [number, number][]) => Math.abs(pts.reduce((s, [x, y], k) => { const [x2, y2] = pts[(k + 1) % pts.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
const RAPPORT = aire(KALAHARI) / aire(BOTSWANA);
if (Math.abs(RAPPORT / (900000 / 581730) - 1) > 0.08) throw new Error(`kalaharisavane : le désert fait ${RAPPORT.toFixed(2)} Botswana`);

const [KX, KY] = pr(23.2, -23.2);

export const dessin: Dessin = (P) => {
  const ka = champ(KALAHARI);
  // Le décor : la côte, les frontières voisines.
  P.trace(COTE, { pas: 2, r: 0.7, c: "bleu" });
  for (const ligne of [NORD, ORANGE]) P.trace(ligne, { pas: 3, r: 0.6, c: "gris" });
  // Le Botswana.
  P.etape("goutte");
  P.trace(BOTSWANA, { ferme: true, pas: 1.3, r: 0.9, c: "encre", t0: 0, t1: 0.3 });
  P.texte(...pr(28.7, -17.45), "Botswana", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Le sable couvre le Botswana et déborde chez ses voisins.
  P.etape("souffle");
  P.semer(ka.dedans, ka.boite, {
    d: 2,
    r: 0.75,
    c: (x, y) => (ka.bord(x, y) < 3 ? "orange" : "jaune"),
    proba: (x, y) => 0.25 + 0.75 * Math.exp(-ka.bord(x, y) / 4),
    t: (x) => (0.35 * (x - ka.boite[0])) / (ka.boite[2] - ka.boite[0]),
  });
  // Les pluies d'été y font pousser herbes et buissons : la savane.
  P.etape("souffle");
  // Les pieds, sur une grille secouée : réguliers sans être alignés, et pas sur le nom.
  const touffes: [number, number][] = [];
  for (let gy = ka.boite[1]; gy < ka.boite[3]; gy += 10)
    for (let gx = ka.boite[0] + ((gy / 10) % 2) * 5.5; gx < ka.boite[2]; gx += 11) {
      const [x, y] = [gx + (P.rng() - 0.5) * 6, gy + (P.rng() - 0.5) * 6];
      if (ka.dedans(x, y) && ka.bord(x, y) > 5 && (Math.abs(x - KX) > 38 || Math.abs(y - KY) > 13)) touffes.push([x, y]);
    }
  touffes.forEach(([x, y]) => {
    const dt = (0.4 * (x - ka.boite[0])) / (ka.boite[2] - ka.boite[0]);
    // Une touffe : trois ou quatre brins qui partent du même pied.
    const n = 3 + Math.floor(P.rng() * 2);
    for (let b = 0; b < n; b++) {
      const a = -Math.PI / 2 + (b - (n - 1) / 2) * 0.45;
      for (let l = 1; l <= 3; l++) P.point(x + Math.cos(a) * l * 1.3, y + Math.sin(a) * l * 1.3, 0.75, "vert", dt);
    }
    P.point(x, y, 0.85, "vert", dt);
  });
  // Le Kalahari.
  P.etape("carillon");
  P.trace(KALAHARI, { ferme: true, pas: 2.4, r: 0.75, c: "rose", t0: 0, t1: 0.3 });
  P.texte(KX, KY, "Kalahari", { police: "sans", gras: true, taille: 18, c: "rose" });
};

// Le vent passe dans les herbes : chaque touffe ploie, toutes avec la même onde.
export const vie: Vie = (p, _i, t) => (p.c === "vert" ? [0.8 * Math.sin(t * 1.7 - p.x * 0.035), 0, 1, 1] : [0, 0, 1, 1]);
