/* 0276061b-6c43-4f96-a6ae-18c75a358d1f — Avec un diamètre initial estimé entre 250 et 300 km, quel astroblème sud-africain, vieux de plus de deux milliards d'années, est le plus grand cratère d'impact météoritique connu sur Terre ? → Dôme de Vredefort. L'Afrique du Sud, puis le petit anneau partiel de collines qui reste du cratère, et autour, à l'échelle de la carte, le cratère d'origine : une bande entre 250 et 300 km de diamètre. */
import { aplat, dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "geovredefort";

// Contours de mémoire, en (longitude, latitude).
const PAYS: [number, number][] = [
  [16.45, -28.63], [16.9, -29.25], [17.3, -30.3], [17.9, -31.3], [18.3, -32.1], [17.95, -33.0], [18.4, -33.9], [18.47, -34.36], [18.8, -34.1],
  [19.3, -34.6], [20.0, -34.83], [21.0, -34.4], [22.15, -34.18], [23.4, -34.05], [24.8, -34.2], [25.6, -33.96], [26.6, -33.7], [27.9, -33.0],
  [29.0, -32.1], [30.0, -31.2], [31.03, -29.86], [32.1, -28.8], [32.89, -26.87], [32.0, -26.9], [31.97, -25.9], [31.95, -25.43], [31.5, -24.4],
  [31.3, -22.42], [30.05, -22.35], [29.4, -22.2], [28.5, -22.6], [27.6, -23.5], [26.9, -24.3], [26.4, -24.6], [25.9, -24.9], [25.6, -25.6],
  [24.5, -25.8], [23.0, -26.0], [22.0, -26.4], [20.9, -26.8], [20.0, -24.76], [20.0, -28.4], [19.0, -28.7], [18.0, -28.9], [17.4, -28.6],
];
const LESOTHO: [number, number][] = [
  [27.0, -29.6], [27.5, -29.0], [28.0, -28.7], [28.6, -28.6], [29.0, -28.9], [29.45, -29.4], [29.2, -29.9], [28.7, -30.3], [28.1, -30.65],
  [27.6, -30.5], [27.3, -30.1],
];
// Le centre du dôme, au sud-ouest de Johannesburg, sur le Vaal.
const DOME: [number, number] = [27.5, -27.0];

// Projection simple : x ∝ longitude × cos(latitude moyenne), y ∝ −latitude ; une seule échelle, en km par point de toile.
const COS = Math.cos(28.5 * (Math.PI / 180)), KM_PAR_PX = 7;
const LON0 = 16.45, LAT0 = -22.2, X0 = 64, Y0 = 18;
const xy = ([lon, lat]: [number, number]): [number, number] => [X0 + ((lon - LON0) * COS * 111.2) / KM_PAR_PX, Y0 + ((LAT0 - lat) * 111.2) / KM_PAR_PX];
const CONTOUR = PAYS.map(xy), ENCLAVE = LESOTHO.map(xy);
const [CX, CY] = xy(DOME);
// Le cratère d'origine : de 250 à 300 km de diamètre ; ce qu'il en reste, un anneau partiel de collines d'environ 70 km.
const R250 = 125 / KM_PAR_PX, R300 = 150 / KM_PAR_PX, R_COLLINES = 35 / KM_PAR_PX;

export const dessin: Dessin = (P) => {
  // Le pays.
  P.etape("souffle");
  aplat(P, CONTOUR, "gris", { d: 1.9, r: 0.6, fond: 0.08, bord: 2.2 });
  P.trace(CONTOUR, { ferme: true, pas: 1.7, r: 0.75, c: "gris", t0: 0, t1: 0.3 });
  P.trace(ENCLAVE, { ferme: true, pas: 2, r: 0.6, c: "gris" });
  P.texte(296, 222, "Afrique du Sud", { police: "sans", gras: true, taille: 14, c: "gris" });
  // Ce qui reste du cratère : un anneau partiel de collines, ouvert au sud-est.
  P.etape("goutte");
  for (let a = Math.PI * 0.58; a <= Math.PI * 1.92; a += 0.13) P.point(CX + R_COLLINES * Math.cos(a), CY + R_COLLINES * Math.sin(a), 0.95, "encre", 0.1 * (a - Math.PI * 0.58));
  // Le cratère d'origine : entre 250 et 300 km de diamètre.
  P.etape("carillon");
  for (const R of [R250, R300]) P.cercle(CX, CY, R, { pas: 1.7, r: 0.8, c: "rose", t0: 0, t1: 0.3 });
  P.semer((x, y) => dist(x, y, CX, CY) > R250 + 0.8 && dist(x, y, CX, CY) < R300 - 0.8, [CX - R300, CY - R300, CX + R300, CY + R300], {
    d: 1.5,
    r: 0.5,
    c: "rose",
    proba: () => 0.45,
    t: () => 0.3 + 0.1 * P.rng(),
  });
  P.texte(CX - 64, CY + 25, "250 à 300 km", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Le cratère palpite autour de son centre, comme l'onde du choc ; le reste ne bouge pas.
export const vie: Vie = vies.respire(CX, CY, { filtre: (p) => p.c === "rose", ampl: 0.05, v: 2.2 });
