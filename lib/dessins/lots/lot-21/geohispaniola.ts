/* 51409557-16a2-4f26-874b-d1f61cab951b — Quelle île des Caraïbes est partagée entre deux pays, Haïti à l'ouest et la République dominicaine à l'est ? → Hispaniola. Une seule île, Hispaniola : Haïti à l'ouest, la République dominicaine à l'est, et la frontière rose qui la coupe du nord au sud. */
import { boite, distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { OptionsDeSemis, Pinceau } from "@/lib/dessins/planche";
export const nom = "geohispaniola";

type Poly = [number, number][];
/** Le dedans d'un polygone, précalculé par rangées de 0,25 unité : quelques comparaisons par essai, au lieu d'un tour du polygone. */
function dedansDe(pts: Poly): (x: number, y: number) => boolean {
  const PAS = 0.25;
  const [x0, y0, x1, y1] = boite(pts, 0);
  const rangees: number[][] = [];
  for (let y = y0; y <= y1 + PAS; y += PAS) {
    const xs: number[] = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if (yi > y !== yj > y) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
    }
    rangees.push(xs.sort((a, b) => a - b));
  }
  return (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    let dans = false;
    for (const v of rangees[Math.round((y - y0) / PAS)]) {
      if (x < v) break;
      dans = !dans;
    }
    return dans;
  };
}
/** L'aplat des pinceaux (bord serré, dedans clairsemé), avec ce dedans précalculé. */
function aplatRapide(P: Pinceau, pts: Poly, c: OptionsDeSemis["c"], o: OptionsDeSemis & { fond?: number; bord?: number } = {}) {
  const fond = o.fond ?? 0.3, bord = o.bord ?? 4;
  P.semer(dedansDe(pts), boite(pts), { d: 1.7, r: 0.7, c, proba: (x, y) => fond + (1 - fond) * Math.exp(-distBord(x, y, pts) / bord), ...o });
}

// Projection simple : x ∝ longitude × cos(19°), y ∝ −latitude.
const K = 54, COS = Math.cos((19 * Math.PI) / 180);
const pr = ([lon, lat]: [number, number]): [number, number] => [16 + (lon + 74.6) * COS * K, 30 + (20.15 - lat) * K];

// La frontière, du nord (l'embouchure du Massacre) au sud (Pedernales) — longitude, latitude.
const FRONTIERE: [number, number][] = [
  [-71.75, 19.72], [-71.7, 19.5], [-71.72, 19.25], [-71.65, 19.1], [-71.75, 18.95], [-71.7, 18.82], [-71.95, 18.65],
  [-71.85, 18.45], [-71.75, 18.3], [-71.75, 18.03],
];
// La côte dominicaine, du Massacre à Pedernales par l'est.
const COTE_RD: [number, number][] = [
  [-71.65, 19.85], [-71.1, 19.88], [-70.7, 19.8], [-70.0, 19.67], [-69.85, 19.4], [-69.6, 19.32], [-69.15, 19.3],
  [-69.35, 19.15], [-69.6, 19.1], [-69.4, 19.02], [-68.9, 19.0], [-68.6, 18.8], [-68.33, 18.6], [-68.37, 18.5],
  [-68.6, 18.35], [-68.97, 18.43], [-69.3, 18.45], [-69.9, 18.47], [-70.3, 18.25], [-70.6, 18.25], [-71.1, 18.2],
  [-71.2, 17.95], [-71.42, 17.6], [-71.65, 17.8],
];
// La côte haïtienne, de Pedernales au Massacre par l'ouest : la presqu'île du sud, le golfe de la Gonâve, celle du nord.
const COTE_HT: [number, number][] = [
  [-72.1, 18.2], [-72.53, 18.23], [-73.0, 18.2], [-73.4, 18.25], [-73.75, 18.2], [-74.0, 18.1], [-74.3, 18.2],
  [-74.45, 18.33], [-74.3, 18.6], [-74.1, 18.65], [-73.6, 18.55], [-73.1, 18.45], [-72.6, 18.5], [-72.35, 18.55],
  [-72.5, 18.85], [-72.7, 19.1], [-72.7, 19.45], [-73.0, 19.6], [-73.4, 19.8], [-73.2, 19.92], [-72.83, 19.94],
  [-72.2, 19.76],
];
const HAITI = [...COTE_HT, ...FRONTIERE].map(pr);
const RD = [...COTE_RD, ...[...FRONTIERE].reverse()].map(pr);
const ILE = [...COTE_RD, ...FRONTIERE.slice(-1), ...COTE_HT, ...FRONTIERE.slice(0, 1)].map(pr);
const ellipse = (lon: number, lat: number, a: number, b: number, rot: number): [number, number][] =>
  Array.from({ length: 12 }, (_, k): [number, number] => {
    const u = (2 * Math.PI * k) / 12;
    const [dx, dy] = [a * Math.cos(u), b * Math.sin(u)];
    return pr([lon + dx * Math.cos(rot) - dy * Math.sin(rot), lat + dx * Math.sin(rot) + dy * Math.cos(rot)]);
  });
// Les îles haïtiennes de la Gonâve et de la Tortue.
const GONAVE = ellipse(-73.05, 18.85, 0.33, 0.08, -0.3);
const TORTUE = ellipse(-72.8, 20.03, 0.18, 0.035, 0);

export const dessin: Dessin = (P) => {
  // Une seule île.
  P.etape("souffle");
  P.trace(ILE, { ferme: true, pas: 1.8, r: 0.85, c: "encre", t0: 0, t1: 0.4 });
  for (const petite of [GONAVE, TORTUE]) P.trace(petite, { ferme: true, pas: 1.5, r: 0.7, c: "encre" });
  // Haïti, à l'ouest.
  P.etape("goutte");
  aplatRapide(P, HAITI, "bleu", { d: 1.7, r: 0.7, fond: 0.25, bord: 3 });
  for (const petite of [GONAVE, TORTUE]) aplatRapide(P, petite, "bleu", { d: 1.3, r: 0.6 });
  P.texte(pr([-73.4, 17.5])[0], 190, "Haïti", { police: "sans", gras: true, taille: 17, c: "bleu" });
  // La République dominicaine, à l'est.
  P.etape("goutte");
  aplatRapide(P, RD, "orange", { d: 1.7, r: 0.7, fond: 0.25, bord: 3 });
  P.texte(252, 196, "République dominicaine", { police: "sans", gras: true, taille: 13.5, c: "orange" });
  // La réponse : la frontière qui partage l'île, du nord au sud.
  P.etape("carillon");
  P.trace(FRONTIERE.map(pr), { pas: 1.6, r: 1.05, c: "rose", t0: 0, t1: 0.3 });
};

// Chaque pays s'allume à son tour, de part et d'autre de la frontière, qui bat.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "rose") return [0, 0, 1 + 0.35 * Math.max(0, Math.sin(t * 3)), 1];
  if (p.c !== "bleu" && p.c !== "orange") return [0, 0, 1, 1];
  const s = Math.sin(t * 1.3);
  return [0, 0, 1 + 0.3 * Math.max(0, p.c === "bleu" ? s : -s), 1];
};
