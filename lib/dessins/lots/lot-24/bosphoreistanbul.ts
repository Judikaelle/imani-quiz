/* a8ecd94f-d7f7-4162-838c-6b06a1d79bc0 — Quel détroit, séparant l'Europe de l'Asie, relie la mer de Marmara à la mer Noire ? → Le détroit du Bosphore. Une carte d'Istanbul, nord en haut : la mer Noire au-dessus, la mer de Marmara au-dessous, la ville sur les deux rives, et le Bosphore, étroit et sinueux, qui coupe l'Europe de l'Asie. */
import { aLaDemande, distSeg, forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "bosphoreistanbul";

type LonLat = readonly [number, number];
// Projection simple autour d'Istanbul : x suit la longitude × cos 41°, y suit −latitude ; 3,7 px par km.
const LON0 = 29.09, LAT0 = 41.09, S = 3.7;
const px = ([lo, la]: LonLat): [number, number] => [180 + (lo - LON0) * 111.32 * Math.cos((LAT0 * Math.PI) / 180) * S, 120 - (la - LAT0) * 110.95 * S];

// Les côtes, d'ouest en est, de mémoire : Kilyos, Rumeli Feneri, Anadolu Feneri, Şile ; Yeşilköy, Sarayburnu, Kadıköy, Kartal, Tuzla.
const NOIRE = ([
  [28.5, 41.38], [28.72, 41.33], [28.85, 41.29], [29.0, 41.255], [29.08, 41.24], [29.11, 41.232],
  [29.15, 41.218], [29.23, 41.22], [29.35, 41.2], [29.6, 41.18],
] as const).map(px);
const MARMARA = ([
  [28.5, 41.0], [28.72, 40.99], [28.78, 40.975], [28.82, 40.96], [28.87, 40.975], [28.93, 40.995], [28.975, 41.005], [28.985, 41.015],
  [29.015, 41.025], [29.02, 41.0], [29.025, 40.978], [29.04, 40.965], [29.09, 40.95], [29.13, 40.92], [29.19, 40.89], [29.25, 40.873],
  [29.3, 40.82], [29.35, 40.8], [29.6, 40.78],
] as const).map(px);
// Le Bosphore, du nord au sud : son axe et sa largeur en km (3,7 km à l'entrée nord, 0,7 km à Rumeli Hisarı).
const AXE = ([
  [29.13, 41.245, 3.5], [29.115, 41.215, 2.8], [29.095, 41.195, 2.2], [29.07, 41.18, 2.6], [29.06, 41.16, 1.6], [29.075, 41.135, 1.8],
  [29.07, 41.11, 1.6], [29.058, 41.09, 0.8], [29.05, 41.075, 1.0], [29.035, 41.055, 1.3], [29.02, 41.04, 1.6], [29.005, 41.025, 2.0],
  [29.0, 41.01, 2.4], [28.997, 40.995, 3],
] as const).map(([lo, la, w]) => [...px([lo, la]), (w * S) / 2] as const);
// La Corne d'Or, l'estuaire qui entre dans la rive européenne.
const CORNE = ([[28.985, 41.02], [28.965, 41.03], [28.945, 41.04], [28.93, 41.05]] as const).map(px);

// La hauteur d'une côte à l'abscisse x.
const cote = (ligne: [number, number][], x: number) => {
  for (let i = 1; i < ligne.length; i++)
    if (x <= ligne[i][0]) {
      const [a, b] = [ligne[i - 1], ligne[i]];
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
    }
  return ligne[ligne.length - 1][1];
};
const aLigne = (x: number, y: number, ligne: [number, number][]) => {
  let m = Infinity;
  for (let i = 1; i < ligne.length; i++) m = Math.min(m, distSeg(x, y, ligne[i - 1], ligne[i]));
  return m;
};
const dansNoire = (x: number, y: number) => y < cote(NOIRE, x);
const dansMarmara = (x: number, y: number) => y > cote(MARMARA, x) || aLigne(x, y, CORNE) < 1.1;
// Le détroit : à moins d'une demi-largeur de son axe, la largeur suivant l'axe. L'écart au bord, positif dedans.
const ecartDetroit = (x: number, y: number) => {
  let m = -Infinity;
  for (let i = 1; i < AXE.length; i++) {
    const [a, b] = [AXE[i - 1], AXE[i]];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
    m = Math.max(m, a[2] + (b[2] - a[2]) * u - Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy));
  }
  return m;
};
/**
 * Un champ calculé une fois, au chargement, sur une grille de pas `pas` — ici l'écart signé au bord du
 * détroit (positif dedans) —, puis lu par interpolation bilinéaire : semer l'interroge des centaines de milliers de fois.
 */
function champ(f: (x: number, y: number) => number, [x0, y0, x1, y1]: readonly number[], pas = 1) {
  const w = Math.ceil((x1 - x0) / pas) + 2, h = Math.ceil((y1 - y0) / pas) + 2;
  const v = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) v[j * w + i] = f(x0 + i * pas, y0 + j * pas);
  return (x: number, y: number) => {
    // Hors de la grille, on lit son bord : pas d'extrapolation.
    const u = Math.min(w - 1, Math.max(0, (x - x0) / pas)), s = Math.min(h - 1, Math.max(0, (y - y0) / pas));
    const i = Math.min(w - 2, Math.floor(u)), j = Math.min(h - 2, Math.floor(s));
    const a = u - i, b = s - j, k = j * w + i;
    return (v[k] * (1 - a) + v[k + 1] * a) * (1 - b) + (v[k + w] * (1 - a) + v[k + w + 1] * a) * b;
  };
}
// Calculé une fois, au demi-pixel, autour du détroit (au-delà, on est loin de l'eau du détroit).
const SD = aLaDemande(() => champ(ecartDetroit, [Math.min(...AXE.map((a) => a[0])) - 16, AXE[0][1] - 16, Math.max(...AXE.map((a) => a[0])) + 16, AXE[AXE.length - 1][1] + 16], 0.5));
const dansDetroit = (x: number, y: number) => SD()(x, y) > 0;
const eau = (x: number, y: number) => dansNoire(x, y) || dansMarmara(x, y) || dansDetroit(x, y);
// Le détroit seul, entre les deux côtes.
const bosphore = (x: number, y: number) => dansDetroit(x, y) && !dansNoire(x, y) && !dansMarmara(x, y);
// L'axe du détroit, prolongé au nord et au sud, sépare les deux rives.
const xAxe = (y: number) => {
  if (y <= AXE[0][1]) return AXE[0][0];
  for (let i = 1; i < AXE.length; i++) if (y <= AXE[i][1]) return AXE[i - 1][0] + ((AXE[i][0] - AXE[i - 1][0]) * (y - AXE[i - 1][1])) / (AXE[i][1] - AXE[i - 1][1]);
  return AXE[AXE.length - 1][0];
};
const europe = (x: number, y: number) => !eau(x, y) && x < xAxe(y);
const asie = (x: number, y: number) => !eau(x, y) && x > xAxe(y);
const CADRE = [62, 16, 298, 224] as const;
// Chaque semis dans sa seule boîte, rognée au cadre : la rive à l'ouest ou à l'est de l'axe, chaque mer au-delà de sa côte.
const XS = AXE.map((a) => a[0]);
const B_EUROPE = [CADRE[0], CADRE[1], Math.max(...XS) + 4, CADRE[3]] as const;
const B_ASIE = [Math.min(...XS) - 4, CADRE[1], CADRE[2], CADRE[3]] as const;
const B_NOIRE = [CADRE[0], CADRE[1], CADRE[2], Math.max(cote(NOIRE, CADRE[0]), cote(NOIRE, CADRE[2]), ...NOIRE.filter(([x]) => x > CADRE[0] && x < CADRE[2]).map(([, y]) => y)) + 2] as const;
const B_MARMARA = [CADRE[0], Math.min(...MARMARA.filter(([x]) => x > CADRE[0] && x < CADRE[2]).map(([, y]) => y), ...CORNE.map(([, y]) => y)) - 3, CADRE[2], CADRE[3]] as const;
// Le cœur d'Istanbul, de part et d'autre de l'entrée sud du détroit.
const [XI, YI] = px([29.01, 41.03]);

export const dessin: Dessin = (P) => {
  // Les deux rives : l'Europe, puis l'Asie.
  P.etape("souffle");
  forme(P, europe, B_EUROPE, "gris", { d: 1.8, r: 0.65, fond: 0.05, t: (x) => (0.25 * (x - 62)) / 236 });
  P.texte(100, 86, "Europe", { police: "sans", gras: true, taille: 16, c: "encre" });
  P.etape("souffle");
  forme(P, asie, B_ASIE, "gris", { d: 1.8, r: 0.65, fond: 0.05, t: (x) => (0.25 * (x - 62)) / 236 });
  P.texte(264, 112, "Asie", { police: "sans", gras: true, taille: 16, c: "encre" });
  // La mer Noire au nord, la mer de Marmara au sud.
  for (const [dedans, ligne, bte] of [[dansNoire, NOIRE, B_NOIRE], [dansMarmara, MARMARA, B_MARMARA]] as const) {
    P.etape("souffle");
    P.semer(dedans, bte, {
      d: 1.9,
      r: 0.65,
      c: "bleu",
      proba: (x, y) => 0.4 + 0.6 * Math.exp(-aLigne(x, y, ligne) / 4),
      t: (x) => (0.25 * (x - 62)) / 236,
    });
  }
  // Istanbul, sur les deux rives.
  P.etape("goutte");
  P.semer((x, y) => !eau(x, y) && Math.hypot(x - XI, (y - YI) * 1.15) < 62, [XI - 64, YI - 60, XI + 64, YI + 60], {
    d: 2.2,
    r: (x, y) => 1.05 - (0.45 * Math.hypot(x - XI, y - YI)) / 62,
    c: "encre",
    proba: (x, y) => 1 - 0.9 * Math.pow(Math.hypot(x - XI, (y - YI) * 1.15) / 62, 1.2),
    t: (x, y) => (0.3 * Math.hypot(x - XI, y - YI)) / 62,
  });
  // Le Bosphore, de la mer Noire à la mer de Marmara.
  P.etape("carillon");
  P.semer(bosphore, [AXE[AXE.length - 1][0] - 12, AXE[0][1] - 12, AXE[0][0] + 12, AXE[AXE.length - 1][1] + 2], {
    d: 0.95,
    r: 0.7,
    c: "rose",
    t: (_x, y) => (0.35 * (y - AXE[0][1])) / (AXE[AXE.length - 1][1] - AXE[0][1]),
  });
};

// Le courant de surface descend le détroit, de la mer Noire vers Marmara ; les deux mers ondulent.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", vies.vague({ axe: "y", v: 40, long: 240, ampl: 0.8, large: 120 })],
  [(p) => p.c === "bleu", vies.flotte({ ampl: 0.9, v: 1, onde: 0.03 })],
);
