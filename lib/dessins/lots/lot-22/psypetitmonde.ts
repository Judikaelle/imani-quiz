/* e8d4d927-7484-4486-8201-9dfb964e395f — Décrite par son auteur en 1967, quelle expérience de psychologie sociale demandait à des volontaires du Nebraska de faire parvenir un courrier à un inconnu de la région de Boston, de connaissance en connaissance ? → L'expérience du petit monde. Sur les États-Unis, la lettre part du Nebraska et change de mains six fois, bond après bond, jusqu'à Boston. */
import { aplat, dansPoly, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "psypetitmonde";

// Une projection simple : x suit la longitude × cos 38°, y suit −latitude.
const K = 7, COS = Math.cos((38 * Math.PI) / 180);
const pr = ([lat, lon]: readonly [number, number]): [number, number] => [18 + (lon + 125) * COS * K, 36 + (49.5 - lat) * K];
// Les États-Unis contigus, de mémoire, par quelques caps et frontières sûrs (latitude, longitude).
const USA: [number, number][] = (
  [
    [48.4, -124.7], [46.2, -124.0], [42.0, -124.3], [40.4, -124.4], [37.8, -122.5], [34.5, -120.5], [34.0, -118.5], [32.5, -117.1],
    [32.7, -114.7], [31.3, -111.0], [31.3, -108.2], [31.8, -106.5], [29.6, -104.4], [29.0, -103.2], [29.8, -101.4], [27.5, -99.5], [25.9, -97.2],
    [27.8, -97.4], [29.3, -94.8], [29.7, -93.8], [29.5, -92.0], [29.0, -89.2], [30.4, -88.5], [30.4, -86.5], [29.9, -84.5], [29.0, -83.0],
    [27.8, -82.7], [25.1, -81.1], [25.8, -80.1], [27.5, -80.3], [30.3, -81.4], [32.0, -80.9], [33.8, -78.0], [35.2, -75.5], [36.9, -76.0],
    [38.9, -74.9], [40.5, -74.0], [41.0, -72.0], [41.6, -70.6], [41.7, -70.0], [42.4, -70.9], [43.6, -70.2], [44.8, -66.9], [47.4, -68.3],
    [47.4, -69.2], [45.0, -71.5], [45.0, -74.7], [43.6, -76.2], [43.3, -79.1], [42.0, -82.5], [43.0, -82.4], [45.8, -82.5], [46.5, -84.4],
    [46.6, -87.5], [46.8, -92.1], [48.0, -89.5], [48.6, -93.4], [49.0, -95.2], [49.0, -123.0],
  ] as const
).map(pr);
// Le Nebraska : 40° N au sud, 43° N au nord, la frontière du Wyoming et du Colorado à l'ouest, le Missouri à l'est.
const NEBRASKA: [number, number][] = (
  [
    [43.0, -104.05], [43.0, -98.5], [42.75, -97.0], [42.5, -96.5], [41.5, -96.0], [40.6, -95.8], [40.0, -95.3], [40.0, -102.05], [41.0, -102.05], [41.0, -104.05],
  ] as const
).map(pr);
const DEPART = pr([41.5, -99.5]);
const BOSTON = pr([42.36, -71.06]);
// Six bonds, cinq relais : la chaîne avance de proche en proche, sans aller droit.
const RELAIS: [number, number][] = [DEPART, pr([39.4, -94.2]), pr([41.8, -89.0]), pr([38.9, -85.3]), pr([41.4, -80.6]), pr([39.6, -76.4]), BOSTON];

export const dessin: Dessin = (P) => {
  // Le décor : la côte et les frontières des États-Unis, à peine semées dedans.
  P.trace(USA, { ferme: true, pas: 2.4, r: 0.65, c: "gris" });
  P.semer((x, y) => dansPoly(x, y, USA) && !dansPoly(x, y, NEBRASKA), [18, 36, 342, 215], { d: 7, r: 0.5, c: "pale", proba: () => 0.6 });
  // Le Nebraska, d'où partent les lettres.
  P.etape("goutte");
  aplat(P, NEBRASKA, "encre", { d: 1.4, r: 0.65, fond: 0.25, bord: 2 });
  P.texte(DEPART[0] - 6, NEBRASKA[0][1] - 12, "Nebraska", { police: "sans", gras: true, taille: 14, c: "encre" });
  // Boston, où vit l'inconnu.
  P.etape("goutte");
  P.bille(BOSTON[0], BOSTON[1], 4, "rose", 0);
  P.texte(BOSTON[0] - 34, BOSTON[1] - 28, "Boston", { police: "sans", gras: true, taille: 14, c: "rose" });
  // La lettre change de mains : six bonds, de connaissance en connaissance.
  for (let k = 0; k < 6; k++) {
    P.etape(k === 5 ? "carillon" : "tic");
    const [[x0, y0], [x1, y1]] = [RELAIS[k], RELAIS[k + 1]];
    const L = Math.hypot(x1 - x0, y1 - y0);
    for (let j = 0; j <= 16; j++) {
      const u = j / 16;
      P.point(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 0.42 * L * Math.sin(Math.PI * u), 1.05, "rose", 0.18 * u);
    }
    if (k < 5) P.bille(x1, y1, 3.2, "encre", 0.18);
    if (k === 5) P.texte(BOSTON[0] + 12, BOSTON[1] + 32, "6", { police: "titre", taille: 30, c: "rose" });
  }
};

// Les six bonds s'allument tour à tour, du Nebraska à Boston.
export const vie: Vie = (p, _i, t) => {
  const bond = p.e - 3;
  if (bond < 0 || p.c !== "rose") return [0, 0, 1, 1];
  return [0, 0, bond === Math.floor(t * 4) % 7 ? 1.9 : 1, 1];
};
