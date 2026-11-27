/* 71d4aa83-1e2a-4bee-a774-3fdefc9c4e00 — Wellington est la capitale de quel pays ? → Nouvelle-Zélande. Les deux îles de la Nouvelle-Zélande : Auckland, en grise, tout au nord ; Wellington, l'étoile rose, au milieu du pays, sur le détroit entre les deux îles, où le vent d'ouest s'engouffre. */
import { boite, distBord, etoile, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { OptionsDeSemis, Pinceau } from "@/lib/dessins/planche";
export const nom = "geowellington";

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

// Projection simple : x ∝ longitude × cos(41°), y ∝ −latitude.
const K = 16, COS = Math.cos((41 * Math.PI) / 180);
const pr = ([lon, lat]: [number, number]): [number, number] => [92 + (lon - 166.4) * COS * K, 14 + (-34.3 - lat) * K];

// Les côtes, de mémoire, par leurs caps et leurs villes côtières (longitude, latitude).
const NORD: [number, number][] = (
  [
    [172.68, -34.43], [173.0, -34.4], [173.5, -34.95], [174.1, -35.2], [174.5, -35.7], [174.75, -36.3], [174.8, -36.85],
    [175.35, -37.15], [175.35, -36.5], [175.85, -36.8], [175.95, -37.4], [176.17, -37.69], [177.0, -37.95], [177.8, -37.6],
    [178.55, -37.69], [178.35, -38.4], [178.0, -38.7], [177.9, -39.15], [177.3, -39.25], [176.9, -39.5], [177.0, -39.65],
    [176.6, -40.3], [176.2, -40.9], [175.8, -41.3], [175.29, -41.61], [175.05, -41.4], [174.8, -41.35], [174.6, -41.3],
    [174.95, -40.98], [175.2, -40.45], [175.0, -39.95], [174.3, -39.6], [173.75, -39.28], [174.1, -39.0], [174.6, -38.6],
    [174.8, -38.05], [174.7, -37.4], [174.45, -36.95], [174.1, -36.4], [173.6, -35.8], [173.1, -35.2],
  ] as [number, number][]
).map(pr);
const SUD: [number, number][] = (
  [
    [172.68, -40.5], [173.0, -40.8], [173.28, -41.27], [173.8, -40.9], [174.3, -41.2], [174.27, -41.73], [173.68, -42.4],
    [173.2, -42.9], [172.75, -43.4], [172.7, -43.53], [173.1, -43.8], [172.6, -43.85], [171.8, -44.1], [171.25, -44.4],
    [170.9, -45.1], [170.7, -45.85], [169.81, -46.45], [168.8, -46.65], [168.33, -46.6], [167.6, -46.25], [166.61, -46.16],
    [166.5, -45.6], [166.9, -45.2], [167.9, -44.6], [168.4, -44.1], [169.04, -43.88], [170.2, -43.15], [170.97, -42.72],
    [171.21, -42.45], [171.45, -41.75], [172.1, -41.0], [172.22, -40.78],
  ] as [number, number][]
).map(pr);
const STEWART: [number, number][] = Array.from({ length: 10 }, (_, k): [number, number] => {
  const a = (2 * Math.PI * k) / 10;
  return pr([167.95 + 0.4 * Math.cos(a), -47.0 + 0.25 * Math.sin(a)]);
});
const AUCKLAND = pr([174.76, -36.85]);
const WELLINGTON = pr([174.78, -41.29]);
// Le vent d'ouest, qui arrive de la mer de Tasman sur le détroit de Cook.
const VENTS: [number, number, number][] = [
  [128, 88, 32],
  [134, 98, 36],
  [124, 108, 30],
];

// Une île : la côte serrée en encre, l'intérieur clairsemé en gris.
const ile = (P: Parameters<Dessin>[0], pts: [number, number][]) =>
  aplatRapide(P, pts, (x, y) => (distBord(x, y, pts) < 2.2 ? "encre" : "gris"), { d: 1.25, r: (x, y) => (distBord(x, y, pts) < 2.2 ? 0.75 : 0.55), fond: 0.22, bord: 2.2 });

export const dessin: Dessin = (P) => {
  // Les deux îles : la forme du pays d'abord.
  P.etape("souffle");
  ile(P, NORD);
  P.etape("souffle");
  ile(P, SUD);
  ile(P, STEWART);
  // Auckland, tout au nord : la ville qu'on attend.
  P.etape("goutte");
  P.disque(AUCKLAND[0], AUCKLAND[1], 4.2, { d: 1, r: 0.9, c: "gris" });
  P.ligne(AUCKLAND[0] - 22, AUCKLAND[1] + 1, AUCKLAND[0] - 7, AUCKLAND[1], { pas: 2.2, r: 0.6, c: "gris" });
  P.texte(AUCKLAND[0] - 26, AUCKLAND[1] + 1, "Auckland", { aligne: "right", police: "sans", gras: true, taille: 14, c: "gris" });
  // La réponse : Wellington, au milieu du pays, sur le détroit.
  P.etape("carillon");
  etoile(P, WELLINGTON[0], WELLINGTON[1], 10, "rose");
  P.disque(WELLINGTON[0], WELLINGTON[1], 3, { d: 0.9, r: 0.85, c: "rose" });
  for (const [x, y, l] of VENTS) P.ligne(x, y, x + l, y + 0.25 * l, { pas: 2.6, r: 0.6, c: "bleu" });
  P.texte(WELLINGTON[0] + 26, WELLINGTON[1] + 6, "Wellington", { aligne: "left", police: "sans", gras: true, taille: 16, c: "rose" });
};

// Le vent souffle par rafales vers le détroit ; l'étoile de la capitale brille.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "bleu") {
    const k = (t * 0.9) % 1;
    return [10 * k - 3, 2.5 * k - 0.75, 1, Math.sin(Math.PI * k) * 0.9 + 0.1];
  }
  if (p.c === "rose") {
    const s = 0.12 * Math.max(0, Math.sin(t * 2.2));
    return [(p.x - WELLINGTON[0]) * s, (p.y - WELLINGTON[1]) * s, 1 + s, 1];
  }
  return [0, 0, 1, 1];
};
