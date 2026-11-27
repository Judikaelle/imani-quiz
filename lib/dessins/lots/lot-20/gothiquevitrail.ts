/* d7db9c40-04e5-48c6-a8ce-d4d6c1aa9d38 — Quel style architectural, aux arcs brisés, domine les grandes cathédrales européennes du XIIe au XVe siècle ? → Le gothique. Deux piles, un arc brisé : le poids de l'arc glisse jusqu'aux piles, et entre elles, déchargé, le mur s'ouvre en un grand vitrail. */
import { dist, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "gothiquevitrail";

const SOL = 206;
const NAISSANCE = 135; // là où l'arc part des piles
const PILES: [number, number][] = [[92, 112], [248, 268]];
// L'arc brisé : deux arcs de cercle dont les centres sont décalés du milieu.
const D = 28, RI = 96, RE = 116;
const centre = (x: number): [number, number] => [x < 180 ? 180 + D : 180 - D, NAISSANCE];
const rayon = (x: number, y: number) => dist(x, y, ...centre(x));
const dansArc = (x: number, y: number) => y <= NAISSANCE && rayon(x, y) >= RI && rayon(x, y) <= RE;
const dansPile = (x: number, y: number) => y >= NAISSANCE && y <= SOL && PILES.some(([a, b]) => x >= a && x <= b);
// La baie : sous l'arc, entre les piles, jusqu'à l'appui.
const APPUI = 190;
const dansBaie = (x: number, y: number) => x > 115 && x < 245 && y < APPUI && (y >= NAISSANCE || rayon(x, y) <= RI - 3);
// Le chemin du poids : de la clé, le long de l'arc, puis au fond de chaque pile.
const RM = (RI + RE) / 2;
const chemin = (s: 1 | -1): [number, number][] => {
  const cx = 180 - s * D;
  const [a0, a1] = s < 0 ? [Math.acos(-D / RM), Math.PI] : [Math.acos(D / RM), 0];
  const pts = Array.from({ length: 17 }, (_, k): [number, number] => {
    const a = a0 + ((a1 - a0) * k) / 16;
    return [cx + RM * Math.cos(a), NAISSANCE - RM * Math.sin(a)];
  });
  pts.push([180 + s * (RM - D), SOL - 12]);
  return pts;
};

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(40, SOL + 2, 320, SOL + 2, { pas: 3.4, r: 0.6, c: "pale" });
  // Les deux piles.
  P.etape("souffle");
  P.semer(dansPile, [92, NAISSANCE, 268, SOL], {
    d: 1.5,
    r: 0.75,
    c: "encre",
    proba: (x, y) => (PILES.some(([a, b]) => x - a < 2.4 || b - x < 2.4) || SOL - y < 2.4 ? 1 : 0.25),
    t: (_x, y) => (0.3 * (SOL - y)) / (SOL - NAISSANCE),
  });
  // L'arc brisé.
  P.etape("goutte");
  P.semer(dansArc, [92, 16, 268, NAISSANCE], {
    d: 1.5,
    r: 0.75,
    c: "encre",
    proba: (x, y) => (rayon(x, y) - RI < 2.4 || RE - rayon(x, y) < 2.4 || NAISSANCE - y < 2 ? 1 : 0.25),
    t: (x) => 0.3 * (1 - Math.abs(x - 180) / 90),
  });
  P.texte(300, 40, "arc brisé", { police: "sans", gras: true, taille: 15, c: "encre" });
  // Le poids glisse le long de l'arc jusqu'au fond des piles.
  P.etape("goutte");
  for (const s of [-1, 1] as const) {
    const pts = chemin(s);
    P.trace(pts, { pas: 4.2, r: 1.3, c: "orange", t0: 0, t1: 0.35 });
    const [x, y] = pts[pts.length - 1];
    P.ligne(x - 5, y - 6, x, y, { pas: 1.4, r: 1.1, c: "orange", t0: 0.35, t1: 0.35 });
    P.ligne(x + 5, y - 6, x, y, { pas: 1.4, r: 1.1, c: "orange", t0: 0.35, t1: 0.35 });
  }
  P.ligne(180, 2, 180, 16, { pas: 2, r: 1.1, c: "orange" });
  // Le mur déchargé s'ouvre : un grand vitrail.
  P.etape("carillon");
  P.semer(dansBaie, [115, 40, 245, APPUI], {
    d: 2.3,
    r: 1.05,
    c: (x, y) => (dist(x, y, 180, 92) < 16 ? "rose" : (Math.floor(x / 13) + Math.floor(y / 15)) % 4 === 0 ? "rose" : "bleu"),
    t: (_x, y) => (0.35 * (APPUI - y)) / (APPUI - 48),
  });
  // Le réseau de plomb : le meneau, deux lancettes, la rose.
  P.ligne(180, 110, 180, APPUI, { pas: 1.8, r: 0.75, c: "encre" });
  P.cercle(180, 92, 18, { pas: 1.8, r: 0.75, c: "encre" });
  for (const x of [148, 212]) {
    // Chaque lancette, brisée elle aussi : deux arcs aux centres décalés.
    const lancette = Array.from({ length: 21 }, (_, k): [number, number] => {
      const s = k < 10 ? -1 : 1;
      const u = k < 10 ? k / 10 : (20 - k) / 10;
      const a = Math.PI - (Math.PI - Math.acos(-10 / 40)) * u;
      return [x - s * 10 + (s < 0 ? 40 * Math.cos(a) : -40 * Math.cos(a)), 150 - 40 * Math.sin(a)];
    });
    P.trace(lancette, { pas: 1.8, r: 0.75, c: "encre" });
  }
  P.ligne(115, APPUI, 245, APPUI, { pas: 1.8, r: 0.9, c: "encre" });
};

// La lumière passe dans le vitrail ; le poids descend le long de l'arc, sans fin.
export const vie: Vie = (p, _i, t) => {
  if (p.e === 4 && p.c !== "encre") {
    const u = p.x + 0.5 * p.y - (((t * 70) % 340) + 60);
    return [0, 0, 1 + 0.45 * Math.exp(-(u * u) / 400), 1];
  }
  if (p.e === 3) {
    const u = p.y - ((t * 60) % 230);
    return [0, 0, 1 + 0.6 * Math.exp(-(u * u) / 120), 1];
  }
  return [0, 0, 1, 1];
};
