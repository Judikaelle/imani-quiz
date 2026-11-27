/* b15776cf-0b11-4839-86f9-fc3c64995f32 — Quel détroit, large d'un peu plus de 80 km à son point le plus étroit, sépare l'Asie de l'Amérique du Nord entre la Russie et l'Alaska ? → Le détroit de Béring. La Tchoukotka et l'Alaska, de mémoire et à la même échelle, presque à se toucher ; l'eau passe entre les deux, et le trait du carillon mesure l'écart, du cap Dejnev au cap du Prince-de-Galles. */
import { boite, dansPoly, distBord, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "beringdetroit";

// Projection simple : x suit la longitude (en degrés ouest, croissant vers l'est) × cos de la latitude moyenne, y suit −latitude.
const LAT0 = 66.3, OUEST0 = 178, NORD0 = 69.05;
const K = 0.362; // px par km
const COS = Math.cos((LAT0 * Math.PI) / 180);
const xy = ([lat, ouest]: readonly number[]): [number, number] => [12 + (OUEST0 - ouest) * COS * 111.32 * K, 18 + (NORD0 - lat) * 110.57 * K];

// La Tchoukotka (Asie), coupée par le bord gauche. En (latitude, longitude ouest).
const ASIE = [
  [69.5, 179.5], [68.5, 178], [67.85, 175.8], [67.1, 174.6], [67.0, 173.0], [66.95, 171.6], [66.2, 169.9], [66.08, 169.65], [65.75, 170.1], [65.55, 171.0],
  [65.4, 172.3], [64.75, 172.3], [64.4, 172.4], [64.35, 173.3], [64.6, 174.8], [65.0, 176.0], [65.4, 178.0], [65.4, 179.5],
].map(xy);
// L'Alaska : la péninsule de Seward, le Kotzebue Sound, le Norton Sound ; coupée par les bords droit, haut et bas.
const AMERIQUE = [
  [65.64, 168.09], [65.95, 167.4], [66.26, 166.07], [66.4, 165.0], [66.55, 163.6], [66.15, 162.6], [66.3, 161.6], [66.85, 161.9], [66.9, 162.6], [67.1, 163.7],
  [67.7, 164.6], [68.35, 166.8], [68.88, 166.2], [69.5, 165.2], [69.5, 156.5], [63.5, 156.5], [63.5, 160.9], [64.3, 160.9], [64.9, 161.6], [64.55, 163.0],
  [64.45, 164.9], [64.5, 165.4], [64.65, 166.4], [65.25, 166.4],
].map(xy);
const DEJNEV = xy([66.08, 169.65]), PRINCE = xy([65.64, 168.09]);
// L'écart des deux caps, en km, sur cette projection : environ 87 km (82 km mesurés sur la sphère).
const ECART_KM = Math.hypot(PRINCE[0] - DEJNEV[0], PRINCE[1] - DEJNEV[1]) / K;
if (ECART_KM < 75 || ECART_KM > 95) throw new Error(`beringdetroit : écart ${ECART_KM} km`);

/** Une terre : bord serré, dedans clairsemé. La boîte est rognée à la toile, et la distance au bord se calcule une fois par point. */
const terre = (P: Parameters<Dessin>[0], pts: [number, number][]) => {
  const [bx0, by0, bx1, by1] = boite(pts);
  const [x0, y0, x1, y1] = [Math.max(4, bx0), Math.max(6, by0), Math.min(356, bx1), Math.min(234, by1)];
  // Un masque par pixel (son centre dedans ou non) ; là où il change d'un voisin à l'autre, on est près du bord et dansPoly tranche.
  const L = Math.ceil(x1 - x0) + 2, H = Math.ceil(y1 - y0) + 2;
  const masque = new Uint8Array(L * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) masque[j * L + i] = dansPoly(x0 + i + 0.5, y0 + j + 0.5, pts) ? 1 : 0;
  const dedans = (x: number, y: number) => {
    const i = Math.min(L - 2, Math.max(1, Math.floor(x - x0))), j = Math.min(H - 2, Math.max(1, Math.floor(y - y0)));
    const v = masque[j * L + i];
    if (v === masque[j * L + i - 1] && v === masque[j * L + i + 1] && v === masque[(j - 1) * L + i] && v === masque[(j + 1) * L + i]) return v === 1;
    return dansPoly(x, y, pts);
  };
  let lx = NaN, ly = NaN, ld = 0;
  const auBord = (x: number, y: number) => {
    if (x !== lx || y !== ly) [lx, ly, ld] = [x, y, distBord(x, y, pts)];
    return ld;
  };
  P.semer(dedans, [x0, y0, x1, y1], {
    d: 1.5,
    r: (x, y) => 0.5 + 0.3 * Math.exp(-auBord(x, y) / 3),
    c: "encre",
    proba: (x, y) => (auBord(x, y) < 1.6 ? 1 : 0.04 + 0.4 * Math.exp(-auBord(x, y) / 4)),
  });
};

// L'eau du détroit : des vaguelettes qui montent du Pacifique vers l'Arctique, entre les deux caps.
const VAGUES: [number, number][] = [];
for (let k = 0; k < 7; k++) {
  const u = k / 6;
  VAGUES.push([DEJNEV[0] + (PRINCE[0] - DEJNEV[0]) * 0.5 + (u - 0.5) * 34, DEJNEV[1] + (PRINCE[1] - DEJNEV[1]) * 0.5 + (0.5 - u) * 60 * 1.6]);
}

export const dessin: Dessin = (P) => {
  // L'Asie.
  P.etape("souffle");
  terre(P, ASIE);
  P.texte(70, 140, "Asie", { police: "sans", gras: true, taille: 16, c: "gris" });
  // L'Amérique.
  P.etape("souffle");
  terre(P, AMERIQUE);
  P.texte(350, 64, "Amérique", { police: "sans", gras: true, taille: 16, c: "gris", aligne: "right" });
  // La mer passe entre les deux.
  P.etape("goutte");
  VAGUES.forEach(([x, y], k) => {
    if (dansPoly(x, y, ASIE) || dansPoly(x, y, AMERIQUE)) return;
    for (let j = -3; j <= 3; j++) P.point(x + j * 1.8, y + 1.2 * Math.sin(j * 1.1), 0.7, "bleu", 0.04 * k);
  });
  // Le carillon : l'écart, d'un cap à l'autre.
  P.etape("carillon");
  const [ax, ay] = DEJNEV, [bx, by] = PRINCE;
  const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
  P.ligne(ax + ux * 3, ay + uy * 3, bx - ux * 3, by - uy * 3, { pas: 1.5, r: 0.95, c: "rose", t0: 0, t1: 0.2 });
  for (const [px, py, s] of [[ax + ux * 3, ay + uy * 3, 1], [bx - ux * 3, by - uy * 3, -1]] as const)
    for (const a of [0.6, -0.6]) {
      const dx = s * (ux * Math.cos(a) - uy * Math.sin(a)), dy = s * (ux * Math.sin(a) + uy * Math.cos(a));
      P.ligne(px, py, px + dx * 6, py + dy * 6, { pas: 1.4, r: 0.85, c: "rose" });
    }
};

// L'eau ondule dans le détroit ; la flèche de l'écart bat doucement.
export const vie: Vie = (p, _i, t) => {
  if (p.c === "bleu") return [0, 1.4 * Math.sin(t * 1.8 - p.y * 0.08), 1, 1];
  if (p.c === "rose") return [0, 0, 1 + 0.25 * Math.sin(t * 3), 1];
  return [0, 0, 1, 1];
};
