/* 8850c6cc-2f85-4fc7-9cc9-0a550567e8b1 — Quelle est la plus grande péninsule du monde, avec une superficie d'environ 3,1 millions de km² ? → La péninsule Arabique. La péninsule, tracée de mémoire d'après quelques côtes sûres, puis les trois mers qui la bordent — mer Rouge, golfe Persique, mer d'Arabie —, et la péninsule entière en rose : 3,1 millions de km². */
import { distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geoarabie";

/** Un polygone découpé en rangées d'un demi-pixel, calculées une fois : `dedans` ne fait plus que compter des croisements. */
function rangees(pts: readonly (readonly number[])[]): (x: number, y: number) => boolean {
  const ys = pts.map((p) => p[1]);
  const y0 = Math.floor(Math.min(...ys) * 2), y1 = Math.ceil(Math.max(...ys) * 2);
  const lignes: number[][] = [];
  for (let k = y0; k <= y1; k++) {
    const y = k / 2, xs: number[] = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if (yi > y !== yj > y) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
    }
    lignes.push(xs.sort((a, b) => a - b));
  }
  return (x, y) => {
    const xs = lignes[Math.round(y * 2) - y0];
    if (!xs) return false;
    let n = 0;
    for (const c of xs) if (c < x) n++;
    return n % 2 === 1;
  };
}

// Projection simple : x suit la longitude × cos(21°), y suit −latitude. Cadre : 32–62,5° E, 11–31° N.
const LON0 = 32, LAT1 = 31, ECH = 10.3, COS = Math.cos((21 * Math.PI) / 180);
const pr = ([lat, lon]: [number, number]): [number, number] => [26 + (lon - LON0) * COS * ECH, 16 + (LAT1 - lat) * ECH];
const geo = (pts: [number, number][]) => pts.map(pr);

// La côte de la péninsule, de la tête du golfe d'Aqaba à l'embouchure du Chatt-el-Arab (latitude, longitude).
const COTE_ARABE: [number, number][] = [
  [29.5, 35.0], [28.4, 34.8], [28.0, 34.6], [27.3, 35.7], [26.2, 36.5], [24.1, 38.0], [21.5, 39.2], [20.2, 40.3],
  [18.2, 41.5], [16.9, 42.55], [14.8, 42.95], [13.3, 43.25], [12.65, 43.45], [12.8, 45.0], [13.35, 45.7], [14.5, 49.1],
  [15.2, 51.2], [15.6, 52.2], [17.0, 54.1], [17.6, 55.9], [18.9, 57.4], [19.7, 57.7], [20.6, 58.9], [22.5, 59.8],
  [23.6, 58.6], [24.35, 56.7], [25.1, 56.35], [26.4, 56.3], [25.8, 55.95], [25.25, 55.3], [24.45, 54.4], [24.1, 52.7],
  [24.6, 51.3], [25.3, 51.55], [25.9, 51.55], [26.15, 51.25], [25.5, 50.8], [24.75, 50.85], [25.6, 50.3], [26.45, 50.1],
  [27.0, 49.65], [28.4, 48.5], [29.4, 47.95], [29.8, 48.3], [29.95, 48.55],
];
// Les terres voisines : l'Afrique et le Sinaï à l'ouest, l'Asie au nord et à l'est.
const AFRIQUE: [number, number][] = [
  [31.5, 31.5], [31.5, 34.3], [29.5, 34.9], [28.5, 34.5], [27.75, 34.25], [28.25, 33.6], [29.0, 32.9], [29.95, 32.55],
  [29.0, 32.65], [28.35, 33.1], [27.25, 33.8], [26.75, 33.95], [25.05, 34.9], [23.95, 35.5], [22.2, 36.6], [19.6, 37.2],
  [18.0, 38.4], [15.6, 39.45], [14.5, 40.9], [13.0, 42.75], [12.4, 43.3], [11.6, 43.15], [11.35, 43.47], [10.45, 45.0],
  [11.3, 49.2], [11.8, 51.3], [10.5, 51.4], [10.5, 31.5],
];
const ASIE: [number, number][] = [
  [31.5, 34.3], [29.5, 34.9], [29.95, 48.55], [30.05, 50.15], [28.95, 50.85], [27.8, 51.5], [27.5, 52.6], [26.55, 54.9],
  [27.2, 56.3], [25.65, 57.8], [25.3, 60.6], [25.1, 63], [25.1, 70], [31.5, 70],
];
const ARABIE = geo([...COTE_ARABE, [31.5, 48.4], [31.5, 36.0]]);
const COTE = geo(COTE_ARABE);
const TERRE_AF = geo(AFRIQUE);
const TERRE_AS = geo(ASIE);
// Les côtes d'en face : de Taba au cap Gardafui, du Chatt-el-Arab au Makran.
const COTES_VOISINES = [geo(AFRIQUE.slice(2, 26)), geo(ASIE.slice(2, 12))];
// Les mers, départagées par leurs détroits : Bab-el-Mandeb et Ormuz.
const [XBAB] = pr([12.6, 43.4]);
const [XORM, YORM] = pr([26.0, 56.6]);
const dansArabie = rangees(ARABIE), dansAfrique = rangees(TERRE_AF), dansAsie = rangees(TERRE_AS);
const mer = (x: number, y: number) => !dansArabie(x, y) && !dansAfrique(x, y) && !dansAsie(x, y);
const YBAB = pr([12.6, 43])[1];
// Chaque mer dans sa boîte : la mer Rouge à l'ouest du détroit, le Golfe avant Ormuz, la mer d'Arabie partout ailleurs.
const BOITES: [number, number, number, number][] = [[24, 14, XBAB, YBAB], [XBAB + 40, 14, XORM, YORM], [24, 14, 338, 226]];
const MERS = [
  (x: number, y: number) => x < XBAB && y < YBAB && mer(x, y),
  (x: number, y: number) => x > XBAB + 40 && x < XORM && y < YORM && mer(x, y),
  (x: number, y: number) => !(x < XBAB && y < YBAB) && !(x > XBAB + 40 && x < XORM && y < YORM) && mer(x, y),
];

export const dessin: Dessin = (P) => {
  // Le décor : les côtes voisines, à peine.
  for (const c of COTES_VOISINES) P.trace(c, { pas: 2.6, r: 0.6, c: "gris" });
  // La péninsule, par sa côte.
  P.etape("souffle");
  P.trace(COTE, { pas: 1.7, r: 0.8, c: "encre", t0: 0, t1: 0.4 });
  // Les trois mers qui la bordent : mer Rouge, golfe Persique, mer d'Arabie.
  MERS.forEach((dedans, k) => {
    P.etape("goutte");
    P.semer(dedans, BOITES[k], { d: 2.9, r: 0.62, c: "bleu", proba: (x, y) => 0.3 + 0.7 * Math.exp(-distBord(x, y, COTE) / 5) });
  });
  // La péninsule entière : 3,1 millions de km².
  P.etape("carillon");
  P.semer(dansArabie, [60, 14, 300, 226], {
    d: 2.2,
    r: 0.7,
    c: "rose",
    // Au nord, la péninsule se fond dans le continent : aucune frontière n'est tracée.
    proba: (x, y) => (0.35 + 0.65 * Math.exp(-distBord(x, y, COTE) / 4)) * Math.min(1, Math.max(0, (y - 14) / 40)),
    t: (x, y) => (0.3 * Math.hypot(x - 175, y - 120)) / 140,
  });
  P.texte(340, 201, "3,1 millions de km²", { aligne: "right", police: "sans", gras: true, taille: 13, c: "rose" });
};

// Les mers ondulent le long des côtes ; la péninsule reste posée.
export const vie: Vie = (p, _i, t) => (p.c === "bleu" ? [0.9 * Math.sin(t * 1.3 + p.y * 0.05), 0.6 * Math.sin(t * 1.1 + p.x * 0.04), 1, 1] : [0, 0, 1, 1]);
