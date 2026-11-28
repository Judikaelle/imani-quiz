/* 2beb2438-3f36-4f86-80af-1cc9c4b49fae — Quelle astronaute est devenue en 1983 la première Américaine à voler dans l'espace ? → Sally Ride. La navette Challenger fait le tour de la Terre, sa trace s'allumant derrière elle, et 1983 au carillon. */
import { aplat, lueur, sphere, tourne, type Dessin, type Points, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "spatialsallyride";

const CX = 148, CY = 138, RT = 52, RO = 82;
// La trace : de bas à gauche, par-dessus la Terre, jusqu'à la navette.
const A0 = (150 * Math.PI) / 180, A1 = (262 * Math.PI) / 180, AN = (290 * Math.PI) / 180;
const NTRACE = 12;
const S = 1.5;
// La navette de profil, le nez devant ; v négatif vers l'extérieur de l'orbite.
const CORPS: [number, number][] = [[-23, -3], [-17, -5], [11, -5], [17, -4], [21, -2], [23, 0], [22, 2], [17, 4], [-19, 4], [-23, 3]];
const DERIVE: [number, number][] = [[-21, -5], [-24, -18], [-20, -18], [-11, -5]];
const AILE: [number, number][] = [[-16, 4], [7, 4], [-11, 8]];
const MOTEURS: [number, number][] = [[-26, -3], [-23, -3], [-23, 2], [-26, 2]];
const enMonde = (pts: Points): [number, number][] => {
  const px = CX + RO * Math.cos(AN), py = CY + RO * Math.sin(AN);
  const tx = -Math.sin(AN), ty = Math.cos(AN), nx = Math.cos(AN), ny = Math.sin(AN);
  return pts.map(([u, v]): [number, number] => [px + S * (u * tx - v * nx), py + S * (u * ty - v * ny)]);
};

export const dessin: Dessin = (P) => {
  // Le décor : l'orbite entière, à peine marquée.
  P.cercle(CX, CY, RO, { pas: 4, r: 0.5, c: "pale" });
  // La Terre.
  P.etape("souffle");
  sphere(P, CX, CY, RT, "bleu", "indigo");
  // La trace du tour s'allume, arc après arc.
  for (let k = 0; k < NTRACE; k++) {
    P.etape("tic");
    const a = A0 + ((A1 - A0) * k) / NTRACE, b = A0 + ((A1 - A0) * (k + 1)) / NTRACE;
    for (let j = 0; j < 9; j++) {
      const u = a + ((b - a) * j) / 9;
      P.point(CX + RO * Math.cos(u), CY + RO * Math.sin(u), 0.7 + (0.6 * k) / NTRACE, "rose", 0.01 * j);
    }
  }
  // Challenger, et l'année.
  P.etape("carillon");
  aplat(P, enMonde(MOTEURS), "gris", { d: 1, r: 0.6, fond: 0.6 });
  aplat(P, enMonde(AILE), "gris", { d: 1, r: 0.6, fond: 0.5, bord: 1.5 });
  aplat(P, enMonde(DERIVE), "encre", { d: 1, r: 0.6, fond: 0.4, bord: 1.4 });
  aplat(P, enMonde(CORPS), "encre", { d: 1, r: 0.6, fond: 0.35, bord: 1.4 });
  P.texte(298, 128, "1983", { police: "titre", taille: 40, c: "rose" });
  P.texte(298, 156, "Challenger", { police: "sans", gras: true, taille: 15, c: "encre" });
};

// Une lueur court sur la trace ; la navette avance et recule un peu sur son orbite.
const NAVETTE = NTRACE + 2;
export const vie: Vie = (p, _i, t) => {
  if (p.e === NAVETTE) return [...tourne(p, CX, CY, 0.035 * Math.sin(t * 1.3)), 1, 1];
  if (p.c === "rose") return [0, 0, lueur(p, CX, CY, t, 0.3, 0.8), 1];
  return [0, 0, 1, 1];
};
