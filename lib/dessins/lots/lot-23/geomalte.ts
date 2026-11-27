/* 2c64a3f3-7a0b-414a-9528-74cc0ce95eeb — Quelle île méditerranéenne, ancienne colonie britannique, a donné son nom au plus petit État membre de l'Union européenne ? → Malte. Le détroit de Sicile à l'échelle : la Sicile et la pointe de l'Italie au nord, la Tunisie au sud, et entre les deux, minuscule, l'archipel maltais. */
import { dansPoly, distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geomalte";

// Projection simple : x ∝ longitude × cos 36°, y ∝ −latitude.
const K = 45.6, LAT0 = 38.55, LON0 = 8.6;
const geo = (pts: [number, number][]): [number, number][] =>
  pts.map(([lat, lon]): [number, number] => [20 + (lon - LON0) * Math.cos((36 * Math.PI) / 180) * K, 15 + (LAT0 - lat) * K]);

// La Sicile, de mémoire, par ses caps et ses ports (latitude, longitude).
const SICILE = geo([
  [38.27, 15.65], [38.27, 15.24], [38.17, 14.75], [38.04, 14.02], [38.12, 13.36], [38.18, 12.73], [38.02, 12.5],
  [37.8, 12.43], [37.65, 12.59], [37.5, 13.08], [37.29, 13.53], [37.1, 13.94], [37.06, 14.25], [36.89, 14.43],
  [36.72, 14.85], [36.69, 15.13], [37.07, 15.29], [37.23, 15.22], [37.5, 15.09], [37.85, 15.29], [38.19, 15.56],
]);
// La pointe de la Calabre, coupée par le haut du cadre.
const CALABRE = geo([
  [39.3, 15.9], [38.42, 15.9], [38.36, 15.85], [38.25, 15.71], [38.22, 15.64], [38.11, 15.65], [37.95, 15.68],
  [37.93, 16.06], [38.15, 16.18], [38.24, 16.26], [38.45, 16.58], [39.3, 16.6],
]);
// La Tunisie (et un bout d'Algérie), coupée à gauche et en bas : ses bords hors cadre ne se voient pas.
const AFRIQUE = geo([
  [36.95, 7.5], [36.95, 8.75], [37.1, 9.1], [37.34, 9.85], [37.22, 10.12], [37.17, 10.19], [36.85, 10.3],
  [36.75, 10.45], [36.85, 10.57], [37.08, 11.05], [36.85, 11.1], [36.45, 10.74], [36.4, 10.62], [36.0, 10.5],
  [35.83, 10.64], [35.77, 10.83], [35.5, 11.07], [35.24, 11.15], [34.74, 10.76], [34.3, 10.1], [33.88, 10.1],
  [33.7, 10.45], [33.5, 11.11], [33.17, 11.57], [32.9, 12.08], [32.0, 12.1], [32.0, 7.5],
]);
// L'archipel : Malte et Gozo (Comino, entre les deux, n'y tiendrait pas).
const MALTE = geo([[35.99, 14.33], [35.95, 14.4], [35.9, 14.51], [35.86, 14.57], [35.82, 14.55], [35.82, 14.5], [35.86, 14.38], [35.93, 14.33]]);
const GOZO = geo([[36.08, 14.19], [36.07, 14.3], [36.02, 14.33], [36.03, 14.2]]);
const [MX, MY] = geo([[35.92, 14.4]])[0];

/**
 * Un masque raster du polygone, au pixel : `dedans` et la distance au bord se lisent
 * dans deux tableaux au lieu de parcourir les cent sommets à chaque essai du semis.
 * La distance est une distance de chanfrein (deux passes), à quelques pour cent de l'exacte.
 */
function masque(pts: [number, number][]) {
  const x0 = Math.floor(Math.min(...pts.map((p) => p[0]))) - 2, y0 = Math.floor(Math.min(...pts.map((p) => p[1]))) - 2;
  const w = Math.ceil(Math.max(...pts.map((p) => p[0]))) + 3 - x0, h = Math.ceil(Math.max(...pts.map((p) => p[1]))) + 3 - y0;
  const dans = new Uint8Array(w * h), dist = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    const yc = y0 + j + 0.5, xs: number[] = [];
    for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
      const [ax, ay] = pts[k], [bx, by] = pts[i];
      if (ay > yc !== by > yc) xs.push(ax + ((yc - ay) * (bx - ax)) / (by - ay));
    }
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2)
      for (let i = Math.max(0, Math.ceil(xs[q] - x0 - 0.5)); i < Math.min(w, xs[q + 1] - x0 - 0.5); i++) dans[j * w + i] = 1;
  }
  for (let n = 0; n < w * h; n++) dist[n] = dans[n] ? 1e9 : 0;
  const pas = (n: number, m: number, c: number) => { if (dist[m] + c < dist[n]) dist[n] = dist[m] + c; };
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const n = j * w + i;
      if (!dans[n]) continue;
      if (i > 0) pas(n, n - 1, 1);
      if (j > 0) { pas(n, n - w, 1); if (i > 0) pas(n, n - w - 1, 1.414); if (i < w - 1) pas(n, n - w + 1, 1.414); }
    }
  for (let j = h - 1; j >= 0; j--)
    for (let i = w - 1; i >= 0; i--) {
      const n = j * w + i;
      if (!dans[n]) continue;
      if (i < w - 1) pas(n, n + 1, 1);
      if (j < h - 1) { pas(n, n + w, 1); if (i < w - 1) pas(n, n + w + 1, 1.414); if (i > 0) pas(n, n + w - 1, 1.414); }
    }
  const rang = (x: number, y: number) => {
    const i = Math.floor(x - x0), j = Math.floor(y - y0);
    return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i;
  };
  return {
    boite: [x0, y0, x0 + w, y0 + h] as const,
    dedans: (x: number, y: number) => { const n = rang(x, y); return n >= 0 && dans[n] === 1; },
    bord: (x: number, y: number) => { const n = rang(x, y); return n < 0 ? 0 : Math.max(0, dist[n] - 0.5); },
  };
}

const terre = (P: Parameters<Dessin>[0], pts: [number, number][], t: (x: number) => number) => {
  const m = masque(pts);
  const [bx0, by0, bx1, by1] = m.boite;
  // Le cadre coupe la terre : on ne sème que dedans.
  P.semer(m.dedans, [Math.max(4, bx0), Math.max(6, by0), Math.min(356, bx1), Math.min(232, by1)], {
    d: 1.3,
    r: (x, y) => (m.bord(x, y) < 2.5 ? 0.85 : 0.6),
    c: "gris",
    proba: (x, y) => 0.1 + 0.9 * Math.exp(-m.bord(x, y) / 2.2),
    t: (x) => t(x),
  });
};

export const dessin: Dessin = (P) => {
  // L'Europe : la Sicile, et la pointe de l'Italie.
  P.etape("souffle");
  terre(P, SICILE, (x) => (0.3 * (x - 100)) / 200);
  terre(P, CALABRE, () => 0.3);
  // L'Afrique du Nord.
  P.etape("souffle");
  terre(P, AFRIQUE, (x) => (0.3 * x) / 140);
  // Et entre les deux, Malte : 316 km².
  P.etape("carillon");
  for (const ile of [MALTE, GOZO]) P.semer((x, y) => distBord(x, y, ile) < 0.6 || dansPoly(x, y, ile), [MX - 12, MY - 10, MX + 12, MY + 10], { d: 0.8, r: 0.6, c: "rose", t: () => 0 });
  P.cercle(MX, MY, 15, { pas: 2.2, r: 0.7, c: "rose", t0: 0.1, t1: 0.35 });
  P.texte(MX + 22, MY + 4, "Malte", { aligne: "left", police: "sans", gras: true, taille: 16, c: "rose" });
  P.texte(MX + 22, MY + 22, "316 km²", { aligne: "left", police: "sans", gras: true, taille: 14, c: "encre" });
};
// Malte bat comme un repère sur la carte ; son cercle respire autour d'elle.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const s = 0.09 * Math.sin(t * 2.2);
  return [(p.x - MX) * s, (p.y - MY) * s, 1, 1];
};
