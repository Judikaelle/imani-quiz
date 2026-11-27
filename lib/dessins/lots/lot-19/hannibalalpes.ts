/* 71959f4b-18e7-48a0-89b5-eb08b75b5702 — Quel général carthaginois a traversé les Alpes avec des éléphants de guerre en 218 av. J.-C. pour envahir l'Italie durant la deuxième guerre punique ? → Hannibal Barca. Les Alpes enneigées, un chemin qui les franchit par un col, et au bout un éléphant de guerre qui descend vers l'Italie : 218 av. J.-C. */
import { aplat, dansPoly, dist, distBord, vies, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "hannibalalpes";

const SOL = 212;
// Les Alpes : trois sommets, un col entre les deux derniers.
const ALPES: [number, number][] = [[18, SOL], [62, 106], [92, 138], [140, 48], [176, 114], [198, 90], [244, SOL]];
const NEIGE = (x: number, y: number) => y < 108 + 4 * Math.sin(x * 0.45);
const COL: [number, number] = [176, 112];
// Le chemin : il monte de la plaine, passe le col, redescend vers l'éléphant.
const CHEMIN: [number, number][] = [[24, 206], [58, 184], [96, 170], [128, 146], [158, 122], [COL[0], COL[1] - 4], [198, 126], [222, 160], [244, 196]];

// L'éléphant, tourné vers la droite (vers l'Italie).
const EX = 290, EY = 168;
const JAMBES = [EX - 21, EX - 9, EX + 9, EX + 20];
const corps = (x: number, y: number) => ((x - EX) / 30) ** 2 + ((y - EY) / 20) ** 2 <= 1;
const tete = (x: number, y: number) => dist(x, y, EX + 30, EY - 12) <= 13;
const jambe = (x: number, y: number) => y >= EY && y <= SOL && JAMBES.some((j) => Math.abs(x - j) <= 4);
// La trompe : une courbe qui descend, de plus en plus fine.
const TROMPE = Array.from({ length: 24 }, (_, k): [number, number] => {
  const u = k / 23;
  return [EX + 40 + 6 * Math.sin(u * 2.2), EY - 8 + 40 * u];
});
const trompe = (x: number, y: number) => TROMPE.some(([a, b], k) => dist(x, y, a, b) <= 4.2 - 2 * (k / 23));
const elephant = (x: number, y: number) => corps(x, y) || tete(x, y) || jambe(x, y) || trompe(x, y);
const RACINE: [number, number] = [EX + 40, EY - 8];

export const dessin: Dessin = (P) => {
  // Le décor : la plaine.
  P.ligne(14, SOL, 346, SOL, { pas: 3.4, r: 0.6, c: "pale" });
  // Les Alpes, la neige en haut.
  P.etape("souffle");
  aplat(P, ALPES, "gris", {
    d: 1.6,
    r: (x, y) => 0.55 + 0.35 * Math.min(1, (y - 48) / 160),
    proba: (x, y) => (NEIGE(x, y) ? 0.02 : 0.1 + 0.3 * Math.min(1, (y - 100) / 110)) + Math.exp(-distBord(x, y, ALPES) / 1.6),
  });
  P.trace(ALPES, { pas: 1.6, r: 0.75, c: "encre" });
  // La limite des neiges.
  for (let x = 20; x < 244; x += 2.2) {
    const y = 108 + 4 * Math.sin(x * 0.45);
    if (dansPoly(x, y + 1, ALPES)) P.point(x, y + 1, 0.6, "gris");
  }
  // Le chemin par le col.
  P.etape("goutte");
  P.trace(CHEMIN, { pas: 4.2, r: 1.1, c: "rose", t0: 0, t1: 0.35 });
  // L'éléphant de guerre, et l'année.
  P.etape("carillon");
  P.semer(elephant, [EX - 32, EY - 26, EX + 48, SOL], {
    d: 1.25,
    r: (x, y) => 0.55 + 0.4 * Math.min(1, Math.max(0, (y - EY + 14) / 40)),
    c: "encre",
    proba: (x, y) => (!elephant(x + 2.2, y) || !elephant(x - 2.2, y) || !elephant(x, y + 2.2) || !elephant(x, y - 2.2) ? 1 : 0.18 + 0.5 * Math.min(1, Math.max(0, (y - EY + 10) / 36))),
  });
  // L'oreille, l'œil, la défense, la queue.
  P.trace(Array.from({ length: 20 }, (_, k): [number, number] => { const a = -1.4 + (k / 19) * 3; return [EX + 22 + 9 * Math.cos(a + Math.PI), EY - 10 + 12 * Math.sin(a)]; }), { pas: 1.2, r: 0.75, c: "encre" });
  P.point(EX + 34, EY - 17, 1.4, "encre");
  P.trace([[EX + 37, EY - 2], [EX + 46, EY + 2], [EX + 52, EY - 2]], { pas: 1.1, r: 0.8, c: "gris" });
  P.trace([[EX - 29, EY - 4], [EX - 35, EY + 8], [EX - 34, EY + 18]], { pas: 1.4, r: 0.7, c: "encre" });
  P.texte(EX - 4, 30, "218 av. J.-C.", { police: "sans", gras: true, taille: 16, c: "rose" });
};

// L'éléphant marche : ses jambes avancent par paires croisées, sa trompe se balance ; une lueur suit le chemin.
const pas = (k: number) => vies.balance(JAMBES[k], EY + 12, { ampl: k % 3 === 0 ? 0.1 : -0.1, v: 2.4 });
export const vie: Vie = vies.selon(
  ...[0, 1, 2, 3].map((k) => [(p: Parameters<Vie>[0]) => p.e === 3 && p.y > EY + 14 && Math.abs(p.x - JAMBES[k]) <= 6, pas(k)] as const),
  [(p) => p.e === 3 && p.x > RACINE[0] - 4 && p.y > RACINE[1] + 6, vies.balance(RACINE[0], RACINE[1], { ampl: 0.08, v: 1.3 })],
  [(p) => p.c === "rose" && p.e === 2, vies.vague({ v: 70, long: 240, ampl: 0.9, large: 120 })],
);
