/* b6556b18-4950-452f-b41e-de44e4834f1d — Quel grand lac d'Afrique a perdu plus de 90 % de sa surface en eau libre entre les années 1960 et les années 1980, sous l'effet des grandes sécheresses ? → Le lac Tchad. Deux fois le même lac, à la même échelle : 25 000 km² d'eau libre à gauche ; à droite, la cuvette asséchée où ne reste qu'une flaque rose, 1 875 km² à l'aire (moins de 2 000). */
import { aplat, dansPoly, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "lactchad";

// Un lac, en coordonnées propres (une forme de lac, pas une carte).
const LAC: [number, number][] = [
  [-20, -70], [12, -72], [40, -60], [56, -38], [60, -12], [52, 8], [58, 28], [50, 52], [28, 66], [4, 62], [-14, 70], [-38, 60], [-54, 36], [-60, 8], [-52, -20], [-42, -46],
];
const aire = (pts: [number, number][]) => Math.abs(pts.reduce((s, [x, y], k) => { const [x2, y2] = pts[(k + 1) % pts.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
const A = aire(LAC);
// La flaque : 1 875 km² pour 25 000, soit 7,5 % de l'aire — moins de 2 000 km².
const RAPPORT = 1875 / 25000;
const RX = 15, RY = (RAPPORT * A) / (Math.PI * RX);
if (Math.abs((Math.PI * RX * RY) / A - RAPPORT) > 1e-9 || RAPPORT * 25000 >= 2000) throw new Error("lactchad : la flaque n'est pas à l'échelle");

const G = { x: 92, y: 112 }, D = { x: 268, y: 112 };
const place = (o: { x: number; y: number }) => LAC.map(([x, y]): [number, number] => [o.x + x, o.y + y]);
// La flaque reste au sud de la cuvette.
const FX = D.x + 18, FY = D.y + 40;

export const dessin: Dessin = (P) => {
  // Le décor : l'ancien rivage, à droite.
  P.trace(place(D), { ferme: true, pas: 3.2, r: 0.6, c: "pale" });
  // Années 1960 : le lac plein.
  P.etape("souffle");
  aplat(P, place(G), "bleu", { d: 1.7, r: 0.7, fond: 0.22, t: (_x, y) => (0.3 * (y - (G.y - 72))) / 144 });
  P.texte(G.x, 222, "25 000 km²", { police: "sans", gras: true, taille: 15, c: "bleu" });
  // Années 1980 : la cuvette sèche.
  P.etape("souffle");
  const sec = place(D);
  P.semer((x, y) => dansPoly(x, y, sec) && ((x - FX) / RX) ** 2 + ((y - FY) / RY) ** 2 > 1.3, [D.x - 62, D.y - 74, D.x + 62, D.y + 72], {
    d: 3.6,
    r: 0.6,
    c: "orange",
    proba: () => 0.55,
    t: (_x, y) => (0.3 * (y - (D.y - 72))) / 144,
  });
  // Ce qui reste : une flaque, moins de 2 000 km².
  P.etape("carillon");
  P.semer((x, y) => ((x - FX) / RX) ** 2 + ((y - FY) / RY) ** 2 <= 1, [FX - RX, FY - RY, FX + RX, FY + RY], { d: 1.05, r: 0.7, c: "rose" });
  P.texte(D.x, 222, "< 2 000 km²", { police: "sans", gras: true, taille: 15, c: "rose" });
};

// Des rides passent sur le grand lac ; la flaque frémit à peine.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "bleu") {
    const u = p.y - (((t * 40) % 190) - 90 + G.y);
    return [0, 0, 1 + 0.45 * Math.exp(-(u * u) / 60), 1];
  }
  if (p.c === "rose") {
    const s = 0.04 * Math.sin(t * 1.8);
    return [(p.x - FX) * s, (p.y - FY) * s, 1, 1];
  }
  return [0, 0, 1, 1];
};
