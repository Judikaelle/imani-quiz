/* 26176568-94c9-43d4-aa78-a01f0add6806 — Quel type de voûte, emblématique de l'art gothique, repose sur des arcs entrecroisés se rejoignant à la clé de voûte ? → La voûte sur croisée d'ogives. Une travée vue du sol, en perspective : quatre piliers, deux ogives diagonales qui montent l'une après l'autre, les voûtains légers posés dessus, et la clé, rose, où elles se croisent ; une fois posée, la poussée descend des ogives vers les piliers. */
import { aplat, dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
import type { Pt } from "@/lib/dessins/planche";
export const nom = "archiogive";

// Une travée carrée, x et z de -1 à 1, vue du sol en perspective, le regard levé vers la voûte : écran = (X, Y).
const OEIL = 0.5, RECUL = 3.1, FOCALE = 215, LEVE = 0.2, MILIEU = 128;
const ecran = (x: number, z: number, h: number): Pt => {
  const [y, p] = [h - OEIL, z + RECUL];
  const [y2, p2] = [y * Math.cos(LEVE) - p * Math.sin(LEVE), y * Math.sin(LEVE) + p * Math.cos(LEVE)];
  return [180 + (FOCALE * x) / p2, MILIEU - (FOCALE * y2) / p2];
};
// L'arc brisé gothique : deux arcs de cercle qui se rencontrent en pointe, 1 au sommet, 0 aux naissances.
const brise = (u: number) => (Math.sqrt(4 - (Math.abs(u) + 1) ** 2) / Math.sqrt(3));
const PILIER = 1, MONTE = 0.85;
const hauteur = (u: number) => PILIER + MONTE * brise(u);
const CLE = ecran(0, 0, PILIER + MONTE);
const COINS: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

/** Un arc de la naissance (x0, z0) à (x1, z1), en passant par sa pointe. */
const arc = (x0: number, z0: number, x1: number, z1: number, n = 60): Pt[] =>
  Array.from({ length: n + 1 }, (_, k): Pt => {
    const s = (2 * k) / n - 1;
    return ecran(x0 + ((x1 - x0) * (s + 1)) / 2, z0 + ((z1 - z0) * (s + 1)) / 2, hauteur(s));
  });

export const dessin: Dessin = (P) => {
  // Le décor : le sol de la travée et ses quatre arcs de bord, pâles.
  P.trace(COINS.map(([x, z]) => ecran(x, z, 0)), { ferme: true, pas: 3.4, r: 0.55, c: "pale" });
  COINS.forEach(([x, z], k) => {
    const [x1, z1] = COINS[(k + 1) % 4];
    P.trace(arc(x, z, x1, z1), { pas: 3, r: 0.6, c: "pale" });
  });
  // Les quatre piliers, ensemble : ce sont eux qui porteront tout.
  P.etape("souffle");
  for (const [x, z] of COINS) {
    const l = 0.07;
    const fut = [ecran(x - l, z, 0), ecran(x + l, z, 0), ecran(x + l, z, PILIER), ecran(x - l, z, PILIER)];
    const [, by] = fut[0], [, hy] = fut[3];
    aplat(P, fut, z > 0 ? "gris" : "encre", { r: z > 0 ? 0.55 : 0.75, d: 1.4, fond: 0.2, bord: 1.4, t: (_px, py) => (0.3 * (by - py)) / (by - hy) });
  }
  // Les deux ogives, l'une après l'autre : elles montent des piliers et se croisent à la clé.
  [[-1, -1, 1, 1], [1, -1, -1, 1]].forEach(([x0, z0, x1, z1]) => {
    P.etape("goutte");
    const pts = arc(x0, z0, x1, z1, 160);
    pts.forEach(([x, y], k) => {
      const u = Math.abs(k / 80 - 1);
      for (const e of [-1.3, 1.3]) P.point(x, y + e, 0.95, "encre", 0.3 * (1 - u));
    });
  });
  // Les voûtains, légers, posés sur les ogives : serrés le long des arcs, clairsemés au milieu.
  P.etape("souffle");
  for (let k = 0; k < 2600; k++) {
    const [x, z] = [P.rng() * 2 - 1, P.rng() * 2 - 1];
    const bord = Math.min(Math.abs(Math.abs(x) - Math.abs(z)), 1 - Math.max(Math.abs(x), Math.abs(z)));
    if (P.rng() > 0.05 + 0.55 * Math.exp(-bord / 0.06)) continue;
    const [X, Y] = ecran(x, z, PILIER + MONTE * brise(Math.min(Math.abs(x), Math.abs(z))));
    P.point(X, Y, z > 0 ? 0.5 : 0.6, "gris", 0.3 * P.rng());
  }
  // La clé de voûte, là où elles se croisent.
  P.etape("carillon");
  P.disque(CLE[0], CLE[1], 7, { d: 1.05, r: 0.75, c: "rose", proba: (x, y) => (dist(x, y, CLE[0], CLE[1]) > 4.5 ? 1 : 0.55) });
  P.texte(CLE[0], 22, "croisée d'ogives", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// La poussée : une lueur part de la clé et descend le long des deux ogives jusqu'aux piliers.
export const vie: Vie = (p, _i, t) => {
  if (p.c !== "encre" || p.e < 2) return p.c === "rose" ? [0, 0, 1 + 0.25 * Math.max(0, Math.sin(t * 2.4)), 1] : [0, 0, 1, 1];
  const d = dist(p.x, p.y, CLE[0], CLE[1]) / 150;
  const u = d - ((t * 0.5) % 1.3);
  return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 0.004), 1];
};
