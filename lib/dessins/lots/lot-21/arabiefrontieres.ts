/* e91dfa34-a1df-44ad-bc92-c023067a8e56 — Avec plus de 2 millions de km², quel est le plus grand pays du Moyen-Orient par la superficie ? → Arabie saoudite. La péninsule Arabique : l'Arabie saoudite s'y remplit, ses frontières nettes se tracent, mais celles du sud-est, avec les Émirats et Oman, restent floues en plein désert. */
import { dansPoly, distBord, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "arabiefrontieres";

// Projection : x suit la longitude × cos(24°), y l'opposé de la latitude.
const K = 10.4, COS = Math.cos((24 * Math.PI) / 180);
const pr = (lon: number, lat: number): [number, number] => [60 + (lon - 34.5) * COS * K, 16 + (32.25 - lat) * K];
const enPx = (pts: number[][]): [number, number][] => pts.map(([lon, lat]) => pr(lon, lat));

// Les frontières de l'Arabie saoudite, de mémoire, morceau par morceau, dans le sens des aiguilles d'une montre.
const MER_ROUGE = enPx([[34.95, 29.36], [34.8, 28.4], [34.6, 28.0], [35.2, 27.6], [35.7, 27.35], [36.45, 26.25], [37.25, 25.05], [38.05, 24.1], [39.0, 22.8], [39.17, 21.5], [40.27, 20.15], [41.08, 19.13], [41.55, 18.2], [42.55, 16.9], [42.75, 16.4]]);
const YEMEN = enPx([[42.75, 16.4], [43.2, 16.7], [43.4, 17.3], [44.2, 17.35], [45.4, 17.3], [46.7, 17.25], [47.1, 16.95], [52.0, 19.0]]);
const OMAN = enPx([[52.0, 19.0], [55.67, 20.0], [55.2, 22.7]]);
const EMIRATS = enPx([[55.2, 22.7], [52.58, 22.94], [51.58, 24.25]]);
const GOLFE = enPx([[51.58, 24.25], [51.3, 24.55], [50.8, 24.75], [50.6, 25.2], [50.2, 25.65], [50.1, 26.45], [50.15, 26.7], [49.65, 27.0], [49.2, 27.5], [48.5, 28.42], [48.42, 28.55]]);
const NORD = enPx([[48.42, 28.55], [47.7, 28.53], [46.55, 29.1], [44.72, 29.2], [42.1, 31.1], [40.4, 31.9], [39.2, 32.15], [37.0, 31.5], [38.0, 30.5], [37.5, 30.0], [36.07, 29.19], [34.95, 29.36]]);
const ARABIE = [...MER_ROUGE, ...YEMEN.slice(1), ...OMAN.slice(1), ...EMIRATS.slice(1), ...GOLFE.slice(1), ...NORD.slice(1, -1)];
// Le reste de la péninsule : la côte du Yémen et d'Oman, celle des Émirats, et le Qatar.
const COTE_SUD = enPx([[42.75, 16.4], [42.95, 15.5], [43.25, 13.3], [43.45, 12.65], [45.0, 12.8], [46.5, 13.4], [49.1, 14.5], [51.0, 15.1], [52.23, 15.6], [54.1, 17.0], [55.4, 17.8], [56.5, 18.0], [57.8, 18.95], [58.4, 20.4], [59.8, 22.5], [58.6, 23.6], [56.7, 24.35], [56.35, 25.1], [56.35, 26.4], [55.95, 25.8], [55.27, 25.27], [54.37, 24.47], [52.7, 24.1], [51.58, 24.25]]);
const QATAR = enPx([[50.8, 24.75], [50.75, 25.5], [51.0, 26.1], [51.2, 26.15], [51.55, 25.6], [51.53, 25.29], [51.3, 24.55]]);
// Les côtes d'en face : l'Afrique et le Sinaï sur la mer Rouge, l'Iran et l'Irak sur le Golfe.
const AFRIQUE = enPx([[34.9, 29.5], [34.25, 27.73], [33.6, 28.6], [32.55, 29.95], [32.7, 28.9], [33.8, 27.25], [35.6, 23.9], [37.2, 19.6], [38.6, 17.8], [39.45, 15.6], [41.2, 14.2], [42.7, 13.0]]);
const IRAN = enPx([[48.0, 29.95], [48.5, 30.0], [49.5, 30.0], [50.8, 28.95], [52.5, 27.4], [54.5, 26.6], [56.3, 27.15], [56.9, 26.9], [57.8, 25.65], [59.5, 25.4], [61.5, 25.1]]);
const LIMITES = [enPx([[52.2, 15.65], [53.1, 16.65], [52.0, 19.0]]), enPx([[55.2, 22.7], [56.0, 24.0], [56.35, 24.9]])];
// Une frontière floue : des points qui s'écartent de part et d'autre du tracé.
const flou = (P: Parameters<Dessin>[0], pts: [number, number][]) => {
  for (let k = 1; k < pts.length; k++) {
    const [[ax, ay], [bx, by]] = [pts[k - 1], pts[k]];
    const L = Math.hypot(bx - ax, by - ay), [nx, ny] = [-(by - ay) / L, (bx - ax) / L];
    for (let s = 0; s < L; s += 0.7) {
      const ecart = (P.rng() + P.rng() + P.rng() - 1.5) * 6;
      P.point(ax + ((bx - ax) * s) / L + nx * ecart, ay + ((by - ay) * s) / L + ny * ecart, 0.75 - 0.06 * Math.abs(ecart), "rose", (0.3 * s) / L);
    }
  }
};

export const dessin: Dessin = (P) => {
  // Le décor : le reste de la péninsule, en pâle.
  P.trace(COTE_SUD, { pas: 1.8, r: 0.65, c: "gris" });
  P.trace(QATAR, { pas: 1.8, r: 0.65, c: "gris" });
  for (const c of [AFRIQUE, IRAN]) P.trace(c, { pas: 2, r: 0.75, c: "pale" });
  for (const l of LIMITES) P.trace(l, { pas: 3.4, r: 0.55, c: "gris" });
  // L'Arabie saoudite, qui couvre presque toute la péninsule.
  P.etape("souffle");
  P.semer((x, y) => dansPoly(x, y, ARABIE), [60, 16, 290, 190], {
    d: 1.7,
    r: 0.65,
    c: "vert",
    proba: (x, y) => 0.2 + 0.8 * Math.exp(-distBord(x, y, ARABIE) / 3),
    t: (_x, y) => (0.35 * (y - 16)) / 170,
  });
  // Ses frontières nettes, au nord et avec le Yémen ; ses côtes.
  P.etape("goutte");
  for (const f of [NORD, YEMEN, MER_ROUGE, GOLFE]) P.trace(f, { pas: 1.5, r: 0.85, c: "encre", t0: 0, t1: 0.3 });
  // Au sud-est, en plein désert, avec les Émirats et Oman : floues.
  P.etape("faux");
  flou(P, OMAN);
  flou(P, EMIRATS);
  P.texte(...pr(56.6, 21.2), "?", { police: "titre", taille: 22, c: "rose" });
  P.texte(...pr(53.6, 23.9), "?", { police: "titre", taille: 18, c: "rose" });
  // La réponse : plus de 2 millions de km².
  P.etape("carillon");
  P.texte(...pr(43.2, 25.3), "+ de 2 millions", { police: "titre", taille: 15, c: "encre" });
  P.texte(...pr(43.2, 23.9), "de km²", { police: "sans", gras: true, taille: 13, c: "encre" });
};

// Le sable brouille les frontières du sud-est : une onde passe dessus, du nord au sud.
export const vie: Vie = vies.selon([(p) => p.c === "rose", vies.vague({ axe: "y", v: 30, ampl: 0.9, large: 120, long: 200 })]);
