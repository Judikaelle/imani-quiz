/* 2c5a0407-a5b3-4051-a395-05da7b574688 — Quel pays d'Amérique du Sud tire son nom de la ligne géographique imaginaire qui le traverse ? → L'Équateur. Le nord de l'Amérique du Sud ; la ligne de l'équateur se tend d'un bord à l'autre, puis le seul pays qui porte son nom s'allume là où elle touche la côte pacifique, îles Galápagos comprises. */
import { aplat, dansPoly, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "equateurecuador";

// Une projection simple : x suit la longitude × cos 21° (la latitude moyenne du continent), y suit −latitude.
const K = 3.05, COS = Math.cos((21 * Math.PI) / 180);
const pr = ([lat, lon]: readonly [number, number]): [number, number] => [158 + (lon + 81.3) * COS * K, 17 + (13 - lat) * K];
const Y_EQ = pr([0, 0])[1];
type LatLon = readonly (readonly [number, number])[];
// La côte, de mémoire, par des caps et des embouchures sûrs (latitude, longitude). 
const COTE_NORD_EST: LatLon = [
  [8.67, -77.37], [8.6, -76.9], [9.4, -75.8], [10.4, -75.5], [11.0, -74.8], [11.25, -74.2], [11.6, -72.9], [12.46, -71.67], [11.0, -71.3], [12.2, -70.0],
  [11.0, -68.4], [10.6, -66.9], [10.6, -64.0], [10.7, -62.5], [9.0, -61.0], [8.6, -60.5], [6.8, -58.2], [5.9, -55.2], [4.9, -52.3], [4.4, -51.5],
  [1.7, -49.9], [0.5, -50.0], [-0.5, -48.0], [-0.8, -47.0], [-2.5, -44.3], [-2.9, -41.8], [-3.7, -38.5], [-4.8, -37.3], [-5.5, -35.2], [-8.05, -34.9],
  [-10.5, -36.4], [-13.0, -38.5], [-15.0, -39.0], [-18.0, -39.6], [-20.3, -40.3], [-22.0, -41.0],
  [-22.9, -42.0], [-23.0, -43.2], [-24.0, -46.3], [-25.5, -48.5], [-27.6, -48.5], [-28.5, -48.8], [-30.0, -50.2], [-32.0, -52.1], [-33.7, -53.4],
  [-34.97, -54.95], [-34.9, -56.2], [-34.47, -57.85], [-34.6, -58.4], [-35.4, -57.2], [-36.3, -56.7], [-38.0, -57.55], [-38.6, -58.7], [-39.0, -62.1],
  [-40.8, -62.2], [-41.1, -63.2], [-41.0, -65.1], [-42.5, -63.6], [-42.9, -64.3], [-44.8, -65.7], [-46.0, -67.6], [-47.1, -65.8], [-47.75, -65.9],
  [-50.0, -68.5], [-51.6, -69.2], [-52.3, -68.4], [-53.8, -67.7], [-54.8, -65.0], [-55.98, -67.27],
];
const COTE_OUEST: LatLon = [
  [7.2, -77.9], [5.5, -77.5], [3.9, -77.1], [1.8, -78.8], [1.45, -78.85], [1.0, -79.6], [0.65, -80.1], [-0.4, -80.5], [-0.95, -80.7], [-2.2, -81.0],
  [-2.6, -80.4], [-2.6, -79.85], [-3.3, -80.1], [-3.5, -80.35], [-4.68, -81.33], [-5.8, -81.1], [-6.8, -79.9], [-8.1, -79.05], [-9.1, -78.6], [-12.0, -77.1],
  [-13.7, -76.2], [-15.4, -75.2], [-17.6, -71.35], [-18.5, -70.3], [-20.2, -70.15], [-22.0, -70.2],
  [-23.6, -70.4], [-25.4, -70.5], [-27.1, -70.9], [-29.9, -71.35], [-33.0, -71.6], [-35.0, -72.2], [-36.8, -73.1], [-37.6, -73.65], [-39.8, -73.4],
  [-42.0, -74.1], [-43.4, -74.3], [-46.6, -75.6], [-48.5, -75.5], [-51.0, -75.2], [-52.6, -74.7], [-54.0, -72.0], [-55.0, -69.5], [-55.98, -67.27],
];
const NORD_EST = COTE_NORD_EST.map(pr), OUEST = COTE_OUEST.map(pr);
const CONTINENT = [...NORD_EST, ...[...OUEST].reverse().slice(1)];
// L'Équateur continental : sa côte, puis ses frontières avec la Colombie et le Pérou.
const ECUADOR = (
  [
    [1.45, -78.85], [1.2, -78.3], [0.85, -77.7], [0.4, -76.6], [0.25, -75.9], [-0.1, -75.25], [-1.0, -75.2], [-1.5, -75.6], [-2.5, -76.7], [-3.0, -77.85],
    [-3.8, -78.4], [-4.6, -79.0], [-5.0, -79.2], [-4.4, -79.9], [-4.0, -80.4], [-3.5, -80.35], [-3.3, -80.1], [-2.6, -79.85], [-2.6, -80.4], [-2.2, -81.0],
    [-0.95, -80.7], [-0.4, -80.5], [0.65, -80.1], [1.0, -79.6],
  ] as const
).map(pr);
// Les Galápagos, à près de mille kilomètres de la côte : l'équateur traverse Isabela, la plus grande.
const GALAPAGOS: [number, number, number][] = (
  [
    [0.1, -91.4, 1.7], [-0.3, -91.25, 1.9], [-0.7, -91.1, 1.9], [-0.95, -90.95, 1.6], [-0.37, -91.55, 1.5], [-0.25, -90.75, 1.4], [-0.65, -90.35, 1.6],
    [-0.85, -89.45, 1.4], [-1.3, -90.45, 1.1], [-1.38, -89.7, 1.0], [0.58, -90.75, 1.0], [0.35, -90.47, 1.0], [0.32, -89.96, 0.9],
  ] as const
).map(([lat, lon, r]) => [...pr([lat, lon]), r]);

export const dessin: Dessin = (P) => {
  // Le décor : la côte, et le continent à peine semé.
  P.trace(NORD_EST, { pas: 2.2, r: 0.7, c: "gris" });
  P.trace(OUEST, { pas: 2.2, r: 0.7, c: "gris" });
  P.semer((x, y) => dansPoly(x, y, CONTINENT) && !dansPoly(x, y, ECUADOR), [100, 10, 300, 235], { d: 4.5, r: 0.5, c: "pale", proba: () => 0.7 });
  // La ligne de l'équateur, tendue d'un bord à l'autre.
  P.etape("souffle");
  P.ligne(20, Y_EQ, 340, Y_EQ, { pas: 3.4, r: 1, c: "bleu", t0: 0, t1: 0.4 });
  P.texte(300, Y_EQ - 11, "équateur", { police: "sans", gras: true, taille: 14, c: "bleu" });
  // Le pays qui porte son nom : là où elle touche le Pacifique.
  P.etape("carillon");
  aplat(P, ECUADOR, "rose", { d: 0.9, r: 0.72, fond: 0.6, bord: 2 });
  for (const [x, y, r] of GALAPAGOS) P.bille(x, y, 0.75 * r, "rose", 0.1);
  P.texte(pr([0, -93])[0], pr([3.6, 0])[1], "Ecuador", { police: "sans", gras: true, taille: 15, c: "rose", aligne: "right" });
};

// Une lueur court sur la ligne, d'ouest en est ; l'Équateur bat doucement.
export const vie: Vie = vies.selon(
  [(p) => p.c === "bleu", vies.vague({ v: 110, ampl: 0.9, large: 120 })],
  [(p) => p.c === "rose" && p.x > 145, vies.respire(...pr([-1.6, -78.4]), { ampl: 0.05, v: 2.2 })],
);
