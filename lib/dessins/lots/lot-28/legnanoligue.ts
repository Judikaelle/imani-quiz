/* 3774ef05-9784-4406-b519-e22cc94a976f — Quelle coalition a infligé une défaite décisive à l'empereur Frédéric Barberousse lors de la bataille de Legnano, en 1176 ? → La Ligue lombarde. La plaine du Pô et ses lacs : l'armée impériale descend du nord, les communes lombardes convergent vers Legnano, la pointe impériale s'y brise, et au carillon Legnano, 1176. */
import { aplat, dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "legnanoligue";

// Projection simple : x suit la longitude × cos(45,6°), y suit −latitude ; 125 unités par degré de latitude.
const S = 125, COS = Math.cos((45.6 * Math.PI) / 180);
const pt = ([lat, lon]: readonly [number, number]): [number, number] => [180 + (lon - 9.6) * COS * S, 120 - (lat - 45.65) * S];
const carte = (pts: [number, number][]) => pts.map(pt);

// Le décor, de mémoire (latitude, longitude) : le Pô et les grands lacs au pied des Alpes.
const PO = carte([[45.07, 7.7], [45.19, 7.89], [45.19, 8.1], [45.13, 8.45], [45.06, 8.65], [45.13, 9.2], [45.06, 9.69], [45.12, 10.02], [44.99, 10.42], [44.92, 10.65], [45.04, 10.75], [45.04, 10.93], [45.07, 11.13], [45.0, 11.3], [44.95, 11.6]]);
const MAJEUR = carte([[46.17, 8.8], [46.06, 8.7], [45.92, 8.55], [45.88, 8.53], [45.76, 8.56], [45.725, 8.63]]);
const COME = carte([[46.14, 9.37], [45.985, 9.26], [45.81, 9.085]]);
const LECCO = carte([[45.985, 9.26], [45.855, 9.39]]);
const ISEO = carte([[45.81, 10.07], [45.72, 10.06], [45.67, 9.96]]);
const GARDE = carte([[45.885, 10.84], [45.76, 10.81], [45.58, 10.71], [45.505, 10.73], [45.44, 10.69], [45.46, 10.61], [45.47, 10.54], [45.6, 10.52], [45.69, 10.66], [45.81, 10.79]]);

const LEGNANO = pt([45.596, 8.915]);
// Des communes de la Ligue, sans les nommer : Milan, Lodi, Plaisance, Bergame, Brescia, Mantoue, Vérone.
// (Pavie et Côme, alliées de l'empereur, n'y sont pas.)
const COMMUNES = carte([[45.464, 9.19], [45.31, 9.5], [45.05, 9.69], [45.7, 9.67], [45.54, 10.22], [45.16, 10.79], [45.44, 10.99]]);
// L'armée impériale descend du nord, par Côme, et sa pointe s'arrête devant Legnano.
const DEPART: [number, number] = [146, 14];
const POINTE: [number, number] = [LEGNANO[0] + 4, LEGNANO[1] - 20];

export const dessin: Dessin = (P) => {
  // Le décor : le Pô et les lacs.
  P.trace(PO, { pas: 2.4, r: 0.6, c: "bleu" });
  for (const lac of [MAJEUR, COME, LECCO, ISEO]) P.trace(lac, { pas: 1.5, r: 0.8, c: "bleu" });
  aplat(P, GARDE, "bleu", { d: 1.5, r: 0.6, fond: 0.15, bord: 2 });
  // L'armée impériale, venue du nord.
  P.etape("souffle");
  const L = dist(DEPART[0], DEPART[1], POINTE[0], POINTE[1]);
  const ux = (POINTE[0] - DEPART[0]) / L, uy = (POINTE[1] - DEPART[1]) / L;
  for (let s = 0; s <= L - 12; s += 2.2)
    for (const o of [-1.4, 1.4]) P.point(DEPART[0] + ux * s - uy * o, DEPART[1] + uy * s + ux * o, 0.95, "encre", (0.4 * s) / L);
  // La pointe : un triangle plein, de 14 de long et 20 de large.
  P.semer(
    (x, y) => {
      const a = (POINTE[0] - x) * ux + (POINTE[1] - y) * uy, b = Math.abs((x - POINTE[0]) * -uy + (y - POINTE[1]) * ux);
      return a >= 0 && a <= 14 && b <= (a * 10) / 14;
    },
    [POINTE[0] - 18, POINTE[1] - 18, POINTE[0] + 18, POINTE[1] + 2],
    { d: 1.1, r: 0.75, c: "encre", t: () => 0.4 },
  );
  // Les communes lombardes se rassemblent vers Legnano.
  P.etape("souffle");
  COMMUNES.forEach(([x, y]) => {
    P.bille(x, y, 3.6, "rose", 0);
    const d = dist(x, y, LEGNANO[0], LEGNANO[1]);
    for (let s = 6; s < d - 8; s += 3.2) P.point(x + ((LEGNANO[0] - x) * s) / d, y + ((LEGNANO[1] - y) * s) / d, 0.7, "rose", 0.1 + (0.3 * s) / d);
  });
  // La pointe impériale se brise sur elles.
  P.etape("faux");
  for (let k = 0; k < 22; k++) {
    const a = (k % 2 ? 0 : Math.PI) + (P.rng() - 0.5) * 1.6, r = 9 + 10 * P.rng();
    P.point(POINTE[0] + r * Math.cos(a), POINTE[1] - 4 + r * Math.sin(a) * 0.7, 0.8 + 0.6 * P.rng(), "gris", 0.15 * P.rng());
  }
  for (let k = -5; k <= 5; k++) {
    const a = Math.PI / 2 + k * 0.17;
    P.point(LEGNANO[0] - 13 * Math.cos(a), LEGNANO[1] - 13 * Math.sin(a), 1.2, "rose", 0.02 * Math.abs(k));
  }
  // Legnano, 1176.
  P.etape("carillon");
  P.bille(LEGNANO[0], LEGNANO[1], 5.5, "rose", 0);
  P.texte(LEGNANO[0] - 10, LEGNANO[1] + 18, "Legnano", { police: "sans", gras: true, taille: 15, c: "rose", aligne: "right" });
  P.texte(300, 52, "1176", { police: "titre", taille: 32, c: "rose" });
};

// Des renforts filent le long des chemins, des communes vers Legnano ; Legnano bat.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "rose") return [0, 0, 1, 1];
  const d = dist(p.x, p.y, LEGNANO[0], LEGNANO[1]);
  if (d < 7) return [0, 0, 1 + 0.18 * Math.max(0, Math.sin(t * 2.4)), 1];
  if (p.e === 2 && p.r < 0.8) {
    const u = d - (200 - ((t * 60) % 200));
    return [0, 0, 1 + 0.9 * Math.exp(-(u * u) / 60), 1];
  }
  return [0, 0, 1, 1];
};
