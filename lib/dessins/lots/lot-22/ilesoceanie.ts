/* bd9c36fb-7227-4155-8b0c-7e31b521b86e — Quelle est l'île la plus vaste d'Océanie ? → Nouvelle-Guinée. Les quatre îles à la même échelle, leurs aires dans le rapport des superficies de l'information : la Tasmanie, l'île du Nord, l'île du Sud, puis la Nouvelle-Guinée qui les écrase. */
import { aplat, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "ilesoceanie";

type LatLon = readonly (readonly [number, number])[];
// Les contours, de mémoire, par quelques caps sûrs (latitude, longitude).
const GUINEE: LatLon = [
  [-0.9, 131.2], [-0.4, 132.0], [-0.4, 132.9], [-0.9, 134.1], [-2.0, 134.2], [-3.2, 135.0], [-2.6, 135.6], [-1.6, 136.4], [-1.8, 137.9],
  [-2.4, 140.0], [-2.6, 141.0], [-3.5, 143.6], [-5.2, 145.8], [-5.9, 147.0], [-6.6, 147.9], [-7.4, 147.6], [-8.4, 148.3], [-9.1, 149.3],
  [-10.2, 150.8], [-10.6, 150.6], [-10.2, 149.0], [-9.5, 147.2], [-8.4, 146.0], [-7.7, 144.5], [-8.6, 143.5], [-9.1, 143.2], [-9.1, 141.0],
  [-8.5, 140.4], [-8.2, 138.6], [-7.2, 138.6], [-5.9, 138.2], [-4.8, 136.6], [-4.1, 135.2], [-3.9, 134.0], [-3.7, 133.7], [-2.9, 132.3],
  [-2.4, 133.4], [-2.0, 132.2], [-1.4, 131.4],
];
const SUD: LatLon = [
  [-40.5, 172.7], [-41.3, 173.3], [-40.9, 174.0], [-41.7, 174.3], [-42.4, 173.7], [-43.5, 172.8], [-43.8, 173.1], [-44.4, 171.3], [-45.1, 171.0],
  [-45.9, 170.7], [-46.5, 169.8], [-46.6, 168.4], [-46.2, 166.6], [-45.4, 166.9], [-44.6, 167.9], [-43.9, 169.0], [-42.7, 171.0], [-41.8, 171.5],
  [-40.8, 172.2],
];
const NORD: LatLon = [
  [-34.4, 172.7], [-34.5, 173.1], [-35.2, 174.1], [-35.8, 174.5], [-36.8, 174.8], [-36.5, 175.5], [-37.7, 176.2], [-38.0, 177.0], [-37.7, 178.5],
  [-38.7, 178.0], [-39.1, 177.9], [-39.5, 176.9], [-40.5, 176.5], [-41.6, 175.3], [-41.3, 174.8], [-39.9, 175.0], [-39.3, 173.8], [-38.0, 174.7],
  [-37.0, 174.5], [-36.4, 174.0], [-35.5, 173.4],
];
const TASMANIE: LatLon = [
  [-40.7, 144.7], [-41.0, 145.9], [-41.1, 146.8], [-40.8, 148.0], [-41.5, 148.3], [-42.2, 148.3], [-43.1, 147.9], [-42.9, 147.3], [-43.6, 146.8],
  [-43.6, 146.0], [-42.8, 145.5], [-42.2, 145.2], [-41.5, 144.8],
];

/** Une île, projetée (x ∝ longitude × cos de sa latitude moyenne), puis mise à l'aire voulue (en km²) et posée en (cx, cy). */
const ECHELLE = 0.0975; // pixels par kilomètre, la même pour toutes
function ile(contour: LatLon, km2: number, cx: number, cy: number): [number, number][] {
  const lat = contour.reduce((s, [a]) => s + a, 0) / contour.length;
  const km = contour.map(([a, o]): [number, number] => [o * 111.2 * Math.cos((lat * Math.PI) / 180), -a * 111.2]);
  let aire = 0, gx = 0, gy = 0;
  km.forEach(([x0, y0], k) => {
    const [x1, y1] = km[(k + 1) % km.length];
    const c = x0 * y1 - x1 * y0;
    aire += c / 2;
    gx += ((x0 + x1) * c) / 6;
    gy += ((y0 + y1) * c) / 6;
  });
  [gx, gy] = [gx / aire, gy / aire];
  // Le contour tracé de mémoire est corrigé pour que son aire soit exactement la superficie donnée.
  const f = Math.sqrt(km2 / Math.abs(aire)) * ECHELLE;
  return km.map(([x, y]) => [cx + (x - gx) * f, cy + (y - gy) * f]);
}
// Les superficies de l'information, en km².
const ILES = {
  guinee: ile(GUINEE, 785753, 122, 112),
  sud: ile(SUD, 150437, 276, 160),
  nord: ile(NORD, 113729, 300, 86),
  tasmanie: ile(TASMANIE, 65022, 330, 200),
};

export const dessin: Dessin = (P) => {
  // Les trois plus petites, l'une après l'autre.
  for (const [cle, c] of [["tasmanie", "gris"], ["nord", "gris"], ["sud", "gris"]] as const) {
    P.etape("goutte");
    aplat(P, ILES[cle], c, { d: 1.1, r: 0.7, fond: 0.3, bord: 2 });
  }
  // La Nouvelle-Guinée, à la même échelle.
  P.etape("carillon");
  aplat(P, ILES.guinee, "rose", { d: 1.25, r: 0.75, fond: 0.26, bord: 2.6, t: (x) => (0.35 * (x - 20)) / 220 });
  P.texte(122, 196, "Nouvelle-Guinée", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// Une lueur fait le tour de la côte de la Nouvelle-Guinée.
export const vie: Vie = vies.lueur(122, 112, { filtre: (p) => p.c === "rose", v: 0.25, ampl: 0.8 });
