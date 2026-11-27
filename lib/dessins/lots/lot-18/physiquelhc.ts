/* 91d161b1-dab1-45cb-8311-390cc03bc646 — Le Grand collisionneur de hadrons (LHC) du CERN, le plus grand accélérateur de particules au monde, mesure environ 27 km de circonférence et se situe majoritairement dans quel pays ? → La France. La frontière franco-suisse coupe l'anneau du LHC : le Jura d'un côté, la Suisse de l'autre ; l'anneau se trace, puis sa grande part française, environ les trois quarts, se colore en rose. */
import { dist, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "physiquelhc";

const CX = 176, CY = 114, R = 76;
// La frontière : à 0,68 R du centre, côté sud-sud-est — l'anneau n'en déborde que d'environ un quart.
const DX = 0.34, DY = 0.94, H = 0.68 * R;
const cote = (x: number, y: number) => (x - CX) * DX + (y - CY) * DY - H;
const FRONTIERE: [number, number][] = Array.from({ length: 41 }, (_, k): [number, number] => {
  const s = -190 + k * 9.5, w = 3 * Math.sin(k * 0.9) + 2 * Math.sin(k * 2.3);
  return [CX + H * DX - s * DY + w * DX, CY + H * DY + s * DX + w * DY];
}).filter(([x, y]) => x >= 18 && x <= 342 && y >= 12 && y <= 230);
// Le Jura : trois sommets, au nord-ouest de l'anneau.
const JURA: [number, number][] = [[18, 54], [38, 26], [52, 40], [66, 16], [80, 38], [90, 28], [104, 48]];
const ANNEAU = (x: number, y: number) => Math.abs(dist(x, y, CX, CY) - R) <= 2.6;
const angle = (x: number, y: number) => (Math.atan2(y - CY, x - CX) + 2.5 * Math.PI) % (2 * Math.PI);

export const dessin: Dessin = (P) => {
  // Le décor : la frontière, et le Jura côté France.
  P.trace(FRONTIERE, { pas: 4, r: 0.75, c: "gris", t0: 0, t1: 0 });
  P.trace(JURA, { pas: 2.4, r: 0.65, c: "pale", t0: 0, t1: 0 });
  P.texte(306, 206, "Suisse", { police: "sans", gras: true, taille: 16, c: "gris" });
  // L'anneau de 27 km se trace, tout autour.
  P.etape("souffle");
  P.semer(ANNEAU, [CX - R - 3, CY - R - 3, CX + R + 3, CY + R + 3], { d: 1.7, r: 0.6, c: "encre", t: (x, y) => (1.1 * angle(x, y)) / (2 * Math.PI) });
  // La réponse : sa plus grande part est en France.
  P.etape("carillon");
  P.semer((x, y) => ANNEAU(x, y) && cote(x, y) < -2, [CX - R - 3, CY - R - 3, CX + R + 3, CY + R + 3], { d: 1.5, r: 0.95, c: "rose", t: (x, y) => (0.5 * angle(x, y)) / (2 * Math.PI) });
  P.texte(50, 132, "France", { police: "sans", gras: true, taille: 20, c: "rose" });
};

// Les particules font le tour de l'anneau : une lueur y court.
export const vie: Vie = vies.lueur(CX, CY, { filtre: (p) => p.e >= 1 && Math.abs(dist(p.x, p.y, CX, CY) - R) < 4, v: 0.35, ampl: 0.8 });
