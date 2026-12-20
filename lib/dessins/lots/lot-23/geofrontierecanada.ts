/* 283ad0d5-9d65-4997-b6da-dda35e6388cc — Quels deux pays partagent la plus longue frontière terrestre du monde ? → Le Canada et les États-Unis. Une carte de l'Amérique du Nord, tracée de mémoire : le Canada, puis les États-Unis, puis leur frontière en deux tronçons — le long de l'Alaska, puis au sud du Canada, du Pacifique à l'Atlantique par les Grands Lacs. */
import { aLaDemande, boite, forme, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Couleur, Pinceau } from "@/lib/dessins/planche";
export const nom = "geofrontierecanada";
// Projection simple : x proportionnel à la longitude × cos(55°), y à −latitude. Îles arctiques omises.
const X = (lon: number) => 30 + (lon + 168.2) * 2.468;
const Y = (lat: number) => 18 + (71.5 - lat) * 4.3;
type Pts = [number, number][];
const proj = (pts: Pts): Pts => pts.map(([lon, lat]): [number, number] => [X(lon), Y(lat)]);

// La frontière principale, du Pacifique (détroit de Juan de Fuca) à l'Atlantique (baie de Passamaquoddy) ; (longitude, latitude).
const SUD: Pts = [
  [-124.7, 48.5], [-123.3, 48.3], [-123.2, 48.7], [-123.05, 49.0], [-95.15, 49.0], [-94.6, 48.7], [-93.0, 48.6], [-91.5, 48.1],
  [-89.6, 48.0], [-88.4, 48.3], [-85.5, 47.3], [-84.8, 46.7], [-84.4, 46.5], [-83.6, 46.1], [-82.5, 45.3], [-82.4, 43.0],
  [-82.5, 42.6], [-83.1, 42.1], [-82.7, 41.7], [-81.2, 42.3], [-79.8, 42.5], [-79.05, 42.9], [-79.05, 43.25], [-78.0, 43.6],
  [-76.5, 43.6], [-76.2, 44.2], [-75.3, 44.85], [-74.7, 45.0], [-71.5, 45.0], [-71.1, 45.3], [-70.6, 45.6], [-70.25, 46.2],
  [-70.0, 46.7], [-69.2, 47.45], [-68.3, 47.35], [-67.8, 47.07], [-67.8, 45.7], [-67.4, 45.55], [-67.0, 44.9],
];
// Le tronçon de l'Alaska, de la mer de Beaufort à l'entrée Dixon : le 141e méridien, puis la ligne du Panhandle.
const ALASKA: Pts = [
  [-141.0, 69.65], [-141.0, 60.3], [-139.0, 60.3], [-137.5, 59.2], [-136.5, 59.6], [-135.1, 59.6], [-133.4, 58.4],
  [-131.8, 56.6], [-130.0, 55.9], [-130.0, 55.3], [-130.6, 54.7],
];
// Les côtes (longitude, latitude).
const COTE_ARCTIQUE_ET_EST: Pts = [
  [-141.0, 69.65], [-135.0, 69.3], [-133.0, 69.5], [-128.0, 70.6], [-124.0, 69.5], [-117.0, 68.9], [-115.0, 67.8], [-108.0, 68.2],
  [-102.0, 68.0], [-96.0, 68.5], [-95.0, 69.0], [-87.0, 68.0], [-84.0, 69.5], [-82.0, 68.0], [-86.0, 66.5], [-88.0, 64.5],
  [-90.7, 63.3], [-94.0, 61.1], [-94.2, 58.8], [-92.5, 57.2], [-82.3, 55.1], [-80.6, 51.3], [-79.0, 51.5], [-78.9, 54.0],
  [-77.5, 55.3], [-78.1, 58.45], [-77.9, 62.4], [-73.0, 62.0], [-69.5, 58.5], [-68.4, 58.1], [-65.5, 59.0], [-64.4, 60.4],
  [-61.7, 56.5], [-60.2, 55.3], [-57.0, 53.7], [-55.7, 52.3], [-57.1, 51.4], [-60.0, 50.2], [-66.4, 50.2], [-69.7, 48.1],
  [-68.5, 48.45], [-64.2, 48.8], [-65.0, 47.9], [-64.8, 47.0], [-64.5, 46.2], [-61.0, 45.6], [-60.4, 47.0], [-59.8, 46.0],
  [-63.6, 44.6], [-65.6, 43.4], [-66.1, 43.8], [-65.8, 44.6], [-64.5, 45.3], [-66.1, 45.2], [-67.0, 44.9],
];
const COTE_BC: Pts = [[-123.05, 49.0], [-123.2, 49.35], [-124.4, 49.8], [-125.5, 50.5], [-127.3, 51.0], [-128.0, 52.0], [-129.0, 53.0], [-130.3, 54.3], [-130.6, 54.7]];
const COTE_EST_US: Pts = [
  [-67.0, 44.9], [-68.8, 44.2], [-70.2, 43.6], [-70.6, 42.6], [-71.0, 42.3], [-70.0, 41.7], [-71.5, 41.4], [-73.8, 40.9],
  [-74.0, 40.6], [-74.0, 39.8], [-74.9, 38.9], [-75.1, 38.3], [-76.0, 37.0], [-75.5, 35.2], [-76.5, 34.6], [-78.0, 33.9],
  [-79.9, 32.8], [-81.0, 32.0], [-81.4, 30.4], [-80.6, 28.4], [-80.1, 26.7], [-80.4, 25.2], [-81.1, 25.1], [-81.8, 26.1],
  [-82.7, 27.9], [-83.0, 29.1], [-84.3, 30.0], [-85.7, 30.1], [-87.3, 30.3], [-88.1, 30.4], [-89.2, 29.1], [-90.5, 29.1],
  [-92.3, 29.6], [-94.8, 29.3], [-97.3, 27.7], [-97.2, 25.95],
  // La frontière du Mexique, puis la côte pacifique jusqu'au cap Flattery.
  [-99.5, 27.5], [-101.4, 29.8], [-103.2, 29.0], [-104.7, 30.6], [-106.5, 31.8], [-108.2, 31.8], [-108.2, 31.3], [-111.1, 31.3],
  [-114.8, 32.5], [-117.1, 32.5], [-118.4, 33.9], [-120.5, 34.5], [-121.9, 36.6], [-122.5, 37.8], [-123.7, 38.9], [-124.4, 40.4],
  [-124.1, 42.0], [-124.5, 43.0], [-124.0, 46.2], [-124.7, 48.4],
];
const COTE_ALASKA: Pts = [
  [-130.6, 54.7], [-133.0, 54.8], [-134.5, 56.5], [-136.6, 58.2], [-139.7, 59.5], [-141.4, 59.9], [-145.8, 60.5], [-147.5, 60.7],
  [-149.4, 60.0], [-151.8, 59.2], [-154.5, 58.0], [-156.5, 56.9], [-159.5, 55.6], [-163.0, 54.9], [-164.8, 54.4], [-162.0, 55.9],
  [-160.0, 56.6], [-157.5, 58.6], [-160.4, 59.0], [-162.2, 58.6], [-163.0, 60.0], [-166.0, 61.8], [-165.0, 62.7], [-161.5, 63.5],
  [-160.8, 63.9], [-165.4, 64.5], [-168.1, 65.6], [-162.6, 66.9], [-166.8, 68.35], [-166.2, 68.9], [-163.0, 69.7], [-160.0, 70.6],
  [-156.8, 71.3], [-148.4, 70.3], [-143.6, 70.1], [-141.0, 69.65],
];
const rebours = (p: Pts): Pts => [...p].reverse();
const CANADA = proj([...COTE_ARCTIQUE_ET_EST, ...rebours(SUD).slice(1, -3), ...COTE_BC.slice(1), ...rebours(ALASKA).slice(1, -1)]);
const ETATS_UNIS = proj([...SUD.slice(0, -1), ...COTE_EST_US.slice(0, -1)]);
const ALASKA_TERRE = proj([...COTE_ALASKA.slice(0, -1), ...ALASKA.slice(0, -1)]);
const ILES: Pts[] = [
  // L'île de Vancouver et Terre-Neuve.
  proj([[-123.3, 48.4], [-124.5, 48.6], [-125.5, 49.0], [-127.0, 49.9], [-128.4, 50.8], [-127.4, 50.7], [-126.0, 50.3], [-124.9, 49.9], [-124.0, 49.3]]),
  proj([[-59.4, 47.6], [-57.5, 50.5], [-55.5, 51.6], [-55.5, 49.5], [-53.5, 49.3], [-52.6, 47.6], [-53.5, 46.6], [-55.9, 47.0]]),
];
const LACS_LL: Pts[] = [
  [[-92.1, 46.7], [-89.6, 48.0], [-88.2, 48.9], [-86.4, 48.75], [-84.9, 47.95], [-84.7, 46.6], [-86.6, 46.45], [-88.4, 47.3], [-90.5, 46.6]],
  [[-87.8, 41.65], [-86.9, 41.75], [-86.2, 42.8], [-86.4, 43.9], [-85.6, 45.2], [-85.0, 45.8], [-86.6, 45.9], [-87.6, 44.8], [-87.9, 43.0]],
  [[-84.6, 45.9], [-81.5, 46.1], [-80.3, 45.6], [-80.0, 44.6], [-81.2, 44.6], [-81.7, 43.3], [-82.4, 43.0], [-82.6, 43.8], [-83.4, 44.0], [-83.3, 45.0]],
  [[-83.4, 41.75], [-81.7, 41.5], [-79.8, 42.2], [-78.9, 42.85], [-80.4, 42.6], [-82.5, 42.0]],
  [[-79.8, 43.3], [-79.2, 43.8], [-77.0, 44.0], [-76.3, 44.2], [-76.2, 43.5], [-77.6, 43.3], [-79.2, 43.15]],
];
const LACS = LACS_LL.map(proj);

// Un masque de la toile au demi-pixel, rempli une fois par balayage de lignes : `dedans` n'y lit plus qu'une case,
// au lieu de parcourir un polygone de cent sommets à chaque essai du semis.
const FIN = 2, LM = 360 * FIN, HM = 240 * FIN;
function masque(polys: Pts[], trous: Pts[]): Uint8Array {
  const m = new Uint8Array(LM * HM);
  const remplir = (pts: Pts, v: number) => {
    for (let j = 0; j < HM; j++) {
      const yc = (j + 0.5) / FIN;
      const xs: number[] = [];
      for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
        const [ax, ay] = pts[k], [bx, by] = pts[i];
        if (ay > yc !== by > yc) xs.push(ax + ((yc - ay) * (bx - ax)) / (by - ay));
      }
      xs.sort((a, b) => a - b);
      for (let q = 0; q + 1 < xs.length; q += 2)
        for (let i = Math.max(0, Math.ceil(xs[q] * FIN - 0.5)); i < Math.min(LM, Math.ceil(xs[q + 1] * FIN - 0.5)); i++) m[j * LM + i] = v;
    }
  };
  for (const p of polys) remplir(p, 1);
  for (const p of trous) remplir(p, 0);
  return m;
}
const lire = (m: Uint8Array) => (x: number, y: number) => {
  const i = Math.floor(x * FIN), j = Math.floor(y * FIN);
  return i >= 0 && j >= 0 && i < LM && j < HM && m[j * LM + i] === 1;
};
const DANS_CANADA = aLaDemande(() => lire(masque([CANADA, ...ILES], LACS)));
const DANS_ETATS_UNIS = aLaDemande(() => lire(masque([ETATS_UNIS, ALASKA_TERRE], LACS)));
const DANS_LAC = aLaDemande(() => lire(masque(LACS, [])));
const toile = (b: [number, number, number, number]): [number, number, number, number] => [Math.max(0, b[0]), Math.max(0, b[1]), Math.min(360, b[2]), Math.min(240, b[3])];

function terre(P: Pinceau, dedans: (x: number, y: number) => boolean, polys: Pts[], c: Couleur) {
  forme(P, dedans, toile(boite(polys.flat(), 1)), c, { d: 1.25, r: 0.62, fond: 0.2, e: 1.6 });
}
/** Un trait de frontière, serré, révélé d'un bout à l'autre. */
function frontiere(P: Pinceau, pts: Pts) {
  P.trace(proj(pts), { pas: 1.1, r: 1.05, c: "rose", t0: 0, t1: 0.45 });
}

export const dessin: Dessin = (P) => {
  // Le décor : les Grands Lacs.
  P.semer(DANS_LAC(), toile(boite(LACS.flat(), 1)), { d: 1.1, r: 0.55, c: "bleu", proba: () => 0.8 });
  // Le Canada.
  P.etape("souffle");
  terre(P, DANS_CANADA(), [CANADA, ...ILES], "gris");
  // Les États-Unis, Alaska compris.
  P.etape("souffle");
  terre(P, DANS_ETATS_UNIS(), [ETATS_UNIS, ALASKA_TERRE], "pale");
  // Le tronçon de l'Alaska.
  P.etape("goutte");
  frontiere(P, ALASKA);
  // Le grand tronçon, au sud du Canada : avec l'autre, 8 891 km.
  P.etape("carillon");
  frontiere(P, SUD);
  P.texte(X(-148), Y(40), "8 891 km", { police: "sans", gras: true, taille: 17, c: "rose" });
};

// Une lueur court le long de la frontière, d'ouest en est.
export const vie: Vie = vies.vague({ filtre: (p) => p.c === "rose", v: 60, ampl: 0.9, large: 140 });
