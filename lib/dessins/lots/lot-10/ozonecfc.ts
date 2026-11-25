/* 40d109a7-9c02-4852-80b2-4cb98a014819 — Quel type de composés chimiques, aujourd'hui interdits par le protocole de Montréal (1987), a été le principal responsable du « trou » qui se creuse chaque printemps austral au-dessus de l'Antarctique ? → Les chlorofluorocarbures (CFC). La Terre, pôle Sud en bas : la couche d'ozone l'entoure, sauf au-dessus de l'Antarctique où elle s'est vidée — et c'est là que sont les CFC, un carbone, deux chlores, deux fluors. */
import { dist, proche, sphere, tourne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "ozonecfc";

const C: [number, number] = [180, 100];
const R = 56, R1 = 70, R2 = 79;
// L'écart d'un angle au pôle Sud (en bas de la toile).
const auSud = (x: number, y: number) => Math.abs(Math.atan2(x - C[0], y - C[1]));
// Trois CFC-12 (CCl2F2), dans le trou.
const MOLECULES: [number, number][] = [-0.5, 0, 0.5].map((a) => [C[0] + (R1 + R2) / 2 * Math.sin(a), C[1] + ((R1 + R2) / 2) * Math.cos(a)]);
const ANTARCTIQUE = C[1] + R * 0.72;

export const dessin: Dessin = (P) => {
  // La Terre.
  P.etape("souffle");
  sphere(P, C[0], C[1], R, "bleu", "indigo");
  // L'Antarctique, au pôle Sud.
  P.etape("goutte");
  P.semer((x, y) => dist(x, y, C[0], C[1]) < R - 1 && y > ANTARCTIQUE, [C[0] - R, ANTARCTIQUE, C[0] + R, C[1] + R], { d: 1.4, r: 0.7, c: "pale" });
  P.trace(
    Array.from({ length: 25 }, (_, k): [number, number] => {
      const a = Math.acos(0.72) * (1 - (2 * k) / 24);
      return [C[0] + R * Math.sin(a), C[1] + R * Math.cos(a)];
    }).concat([[C[0] - R * Math.sin(Math.acos(0.72)), ANTARCTIQUE], [C[0] + R * Math.sin(Math.acos(0.72)), ANTARCTIQUE]]),
    { ferme: true, pas: 1.8, r: 0.7, c: "gris" },
  );
  // La couche d'ozone, qui se vide au-dessus du pôle Sud.
  P.etape("souffle");
  P.semer((x, y) => { const d = dist(x, y, C[0], C[1]); return d > R1 && d < R2; }, [C[0] - R2, C[1] - R2, C[0] + R2, C[1] + R2], {
    d: 1.7,
    r: 0.75,
    c: "violet",
    proba: (x, y) => 1 - 0.96 * Math.exp(-(auSud(x, y) ** 2) / 0.3),
    t: (x, y) => (0.4 * (Math.PI - auSud(x, y))) / Math.PI,
  });
  // Les CFC, dans le trou : un carbone, deux chlores (verts), deux fluors.
  MOLECULES.forEach(([x, y], k) => {
    P.etape(k === 2 ? "carillon" : "tic");
    [0, 1, 2, 3].forEach((j) => {
      const a = 0.6 + (j * Math.PI) / 2 + k;
      P.bille(x + 8.5 * Math.cos(a), y + 8.5 * Math.sin(a), j % 2 ? 3.2 : 4, j % 2 ? "gris" : "vert", 0.02 * j);
    });
    P.bille(x, y, 3.6, "encre", 0.1);
    if (k === 2) P.texte(C[0], 216, "CFC", { police: "titre", taille: 22, c: "rose" });
  });
};

// Chaque molécule tourne sur elle-même ; la couche d'ozone respire à peine.
export const vie: Vie = (p, _i, t) => {
  if (p.e >= 4) {
    const k = proche(p.x, p.y, MOLECULES);
    return [...tourne(p, MOLECULES[k][0], MOLECULES[k][1], 0.5 * Math.sin(t * 1.3 + k * 2)), 1, 1];
  }
  if (p.c === "violet") {
    const s = 0.015 * Math.sin(t * 1.2);
    return [(p.x - C[0]) * s, (p.y - C[1]) * s, 1, 1];
  }
  return [0, 0, 1, 1];
};
