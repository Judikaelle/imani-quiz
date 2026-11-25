/* b30b3464-00f6-466d-911b-e626de573369 — Formulée en 1611 par un astronome allemand, quelle conjecture sur l'empilement de sphères égales — affirmant qu'une densité maximale d'environ 74 % (π/(3√2)) est atteinte par l'empilement compact — Thomas Hales a-t-il annoncé avoir démontrée en 1998 à l'aide d'un programme informatique ? → La conjecture de Kepler. Une pyramide d'oranges se monte couche par couche (16, 9, 4, 1), chaque orange logée dans le creux de celles du dessous : l'empilement compact, qui remplit environ 74 % de l'espace. */
import { borne, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "keplerorange";

// L'espace : X vers la droite, Y vers le haut, Z vers le fond ; des sphères de rayon 1.
// Couche L : (4 − L)² sphères, décalées d'un rayon, montées de √2 (l'empilement compact).
type S3 = { X: number; Y: number; Z: number; L: number };
const SPH: S3[] = [];
for (let L = 0; L < 4; L++) for (let i = 0; i < 4 - L; i++) for (let j = 0; j < 4 - L; j++) SPH.push({ X: 2 * i + L, Y: L * Math.SQRT2, Z: 2 * j + L, L });
// La vue : de face, un peu de côté et d'en haut (projection oblique).
const K = 21, AO = 0.42, BO = 0.36, X0 = 62, Y0 = 196;
const ecran = ({ X, Y, Z }: S3): [number, number] => [X0 + K * (X + AO * Z), Y0 - K * (Y + BO * Z)];
// Plus une sphère est proche de l'œil, plus elle passe devant.
const proximite = ({ X, Y, Z }: S3) => AO * X + BO * Y - Z;
const CENTRES = SPH.map(ecran);
const devant = SPH.map((s, k) => SPH.map((_, j) => j).filter((j) => j !== k && proximite(SPH[j]) > proximite(s) + 1e-9 && Math.hypot(CENTRES[j][0] - CENTRES[k][0], CENTRES[j][1] - CENTRES[k][1]) < 2 * K));
const SOMMET = CENTRES[SPH.length - 1];

export const dessin: Dessin = (P) => {
  // Le décor : l'étal où repose la pyramide.
  P.ligne(30, Y0 + K + 2, 330, Y0 + K + 2, { pas: 3.2, r: 0.7, c: "pale" });
  // Une couche par étape ; chaque orange, ombrée, n'est dessinée que là où aucune autre ne la cache.
  for (let L = 0; L < 4; L++) {
    P.etape(L === 3 ? "carillon" : "souffle");
    SPH.forEach((s, k) => {
      if (s.L !== L) return;
      const [cx, cy] = CENTRES[k];
      const R = K - 0.6;
      const vue = (x: number, y: number) => Math.hypot(x - cx, y - cy) <= R && devant[k].every((j) => Math.hypot(x - CENTRES[j][0], y - CENTRES[j][1]) > K + 0.8);
      const debut = 0.25 * borne((cx - X0) / 260);
      const ombre = (x: number, y: number) => borne(Math.hypot(x - (cx - R * 0.4), y - (cy - R * 0.45)) / (R * 1.5));
      // Le dedans, clairsemé et plus serré à l'ombre.
      P.semer((x, y) => vue(x, y) && Math.hypot(x - cx, y - cy) < R - 2, [cx - R, cy - R, cx + R, cy + R], {
        d: 1.6,
        r: (x, y) => 0.5 + 0.45 * ombre(x, y),
        c: (x, y) => (P.rng() < ombre(x, y) ** 2 * 0.8 ? "rouge" : "orange"),
        proba: (x, y) => 0.14 + 0.86 * ombre(x, y) ** 1.2,
        t: () => debut + 0.1 * P.rng(),
      });
      // Le bord, net, là où il se voit.
      for (let j = 0; j < 84; j++) {
        const a = (2 * Math.PI * j) / 84;
        const [x, y] = [cx + R * Math.cos(a), cy + R * Math.sin(a)];
        if (vue(x, y)) P.point(x, y, 0.8, "rouge", debut + 0.12);
      }
    });
  }
  P.texte(292, 70, "≈ 74 %", { police: "titre", taille: 28, c: "rose", gras: true });
};

// L'orange du sommet roule à peine dans son creux ; les autres ne bougent pas.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 4) return [0, 0, 1, 1];
  const a = 0.06 * Math.sin(t * 1.3);
  const [px, py] = [SOMMET[0], SOMMET[1] + K * 1.6];
  const [dx, dy] = [p.x - px, p.y - py];
  return [dx * Math.cos(a) - dy * Math.sin(a) - dx, dx * Math.sin(a) + dy * Math.cos(a) - dy, 1, 1];
};
