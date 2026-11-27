/* 137d3778-27bd-4714-a518-f183ad62fd48 — Quels polluants atmosphériques, émis notamment par la combustion de combustibles fossiles, sont les principaux responsables des pluies acides ? → Le dioxyde de soufre et les oxydes d'azote. Une cheminée lâche deux fumées, SO₂ en jaune et NOx en orange, qui montent dans un nuage ; il en retombe une pluie rose, acide. */
import { dist, rect, vies, aplat, type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "pluieacide";

const SOL = 214;
const CHEMINEE = rect(44, 120, 64, SOL);
const BOUCHE: [number, number] = [54, 116];
const NX = 238, NY = 62; // le nuage
const NUAGE: [number, number, number][] = [[NX - 58, NY + 10, 22], [NX - 26, NY - 6, 28], [NX + 14, NY - 10, 30], [NX + 50, NY + 4, 24], [NX - 2, NY + 14, 26], [NX + 72, NY + 16, 16]];
const dansNuage = (x: number, y: number) => y <= NY + 30 && NUAGE.some(([a, b, r]) => dist(x, y, a, b) <= r);
// Les deux fumées : de la bouche au flanc du nuage, l'une au-dessus de l'autre.
const fumee = (dy: number) => Array.from({ length: 9 }, (_, k): [number, number, number] => {
  const u = k / 8;
  return [BOUCHE[0] + 6 + 120 * u, BOUCHE[1] - 8 - 40 * u - dy * (0.4 + u) + 6 * Math.sin(u * 5 + dy), 5 + 6 * u];
});
const SO2 = fumee(14), NOX = fumee(-8);
// La pluie : des gouttes en biais, posées sans hasard pour que leur chute se calcule.
const GOUTTES: [number, number][] = Array.from({ length: 46 }, (_, k): [number, number] => [NX - 70 + ((k * 0.618034) % 1) * 150, NY + 40 + ((k * 0.414214 + 0.3) % 1) * 112]);

export const dessin: Dessin = (P) => {
  // Le décor : le sol.
  P.ligne(16, SOL, 344, SOL, { pas: 3.4, r: 0.6, c: "pale" });
  // La cheminée, qui brûle du charbon ou du pétrole.
  P.etape("souffle");
  aplat(P, CHEMINEE, "encre", { d: 1.4, bord: 2.5 });
  // Deux fumées : le dioxyde de soufre, puis les oxydes d'azote.
  for (const [boules, c, nom, dy] of [[SO2, "jaune", "SO₂", -22], [NOX, "orange", "NOx", 24]] as const) {
    P.etape("goutte");
    boules.forEach(([x, y, r], k) => P.disque(x, y, r, { d: 1.6, r: 0.75, c, t: () => 0.04 * k + 0.02 * P.rng(), proba: (px, py) => 0.35 + 0.65 * Math.min(1, dist(px, py, x, y) / r) }));
    P.texte(boules[4][0], boules[4][1] + dy, nom, { police: "sans", gras: true, taille: 15, c: "encre" });
  }
  // Le nuage où elles s'oxydent en acides.
  P.etape("souffle");
  P.semer(dansNuage, [NX - 82, NY - 42, NX + 90, NY + 32], {
    d: 1.6,
    r: 0.75,
    c: () => (P.rng() < 0.35 ? "rose" : "gris"),
    proba: (x, y) => (!dansNuage(x + 2.4, y) || !dansNuage(x - 2.4, y) || !dansNuage(x, y + 2.4) || !dansNuage(x, y - 2.4) ? 1 : 0.28),
  });
  // La pluie acide.
  P.etape("carillon");
  GOUTTES.forEach(([x, y], k) => {
    for (let j = 0; j < 4; j++) P.point(x - j * 1.3, y - j * 3, 1.05 - 0.15 * j, "rose", 0.004 * k);
  });
};

// Les fumées montent en ondulant ; la pluie tombe, chaque goutte d'un bloc.
const goutte = (p: { x: number; y: number }) => {
  let k = 0, m = Infinity;
  GOUTTES.forEach(([x, y], j) => {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < m) [m, k] = [d, j];
  });
  return k;
};
export const vie: Vie = vies.selon(
  [(p) => p.e === 5, (p, _i, t) => {
    const u = (t * 0.9 + goutte(p) * 0.618) % 1;
    return [-2.6 * u, 8 * u, 1, 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 1.1))];
  }],
  [(p) => p.e === 2 || p.e === 3, vies.vague({ v: 50, long: 140, ampl: 0.5, large: 200 })],
);
