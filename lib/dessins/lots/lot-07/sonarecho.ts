/* 3d813259-cbf8-4087-b55f-426c231bb51a — Quelle paire réunit deux groupes d'animaux sans proche parenté qui ont, chacun de son côté, développé l'écholocation pour se repérer et chasser ? → Les chauves-souris et les dauphins. Dans l'air, une chauve-souris lance un cri vers un papillon de nuit et l'écho lui revient ; sous l'eau, un dauphin fait le même aller-retour vers un poisson. */
import type { Pinceau } from "@/lib/dessins/planche";
import { aplat, vies, type Dessin, type Points, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "sonarecho";

const MER = 122;
// La chauve-souris, de face, ailes ouvertes : la moitié droite, puis son miroir (centrée en 0, 0).
const DEMI = [
  [0, -8], [6, -21], [9, -9], [13, -8], [26, -14], [40, -18], [54, -20], [64, -15],
  [52, -3], [54, 10], [41, 4], [37, 18], [27, 8], [15, 18], [6, 21],
];
const CHAUVE = [...DEMI.map(([x, y]) => [-x, y]).reverse().slice(0, -1), ...DEMI.slice(0, -1).map(([x, y]) => [x, y]), [0, 23]];
// Les doigts de l'aile : de l'épaule à chaque pointe.
const DOIGTS = [[64, -15], [54, 10], [37, 18]];
// Le dauphin, de profil, tourné vers la droite (centré en 0, 0) : le rostre, le melon, l'aileron courbe.
const DAUPHIN = [
  [62, 3], [52, 0], [45, -2], [39, -8], [31, -12], [17, -15], [6, -15], [0, -21], [-6, -28], [-13, -31], [-11, -25], [-10, -18], [-13, -14],
  [-25, -11], [-38, -6], [-47, -3], [-54, -8], [-63, -15], [-61, -6], [-57, 0], [-61, 6], [-63, 13], [-53, 7], [-45, 3],
  [-30, 8], [-14, 12], [4, 13], [10, 13], [3, 21], [-1, 25], [6, 24], [17, 14], [29, 11], [39, 8], [47, 5], [62, 4],
];
const place = (pts: Points, cx: number, cy: number) => pts.map(([x, y]) => [cx + x, cy + y]);
const BAT = { x: 84, y: 60 }, PAPILLON = { x: 296, y: 58 };
const DAU = { x: 86, y: 180 }, POISSON = { x: 292, y: 182 };

// Des arcs de son : centrés sur la bouche, ouverts vers `sens`.
function arcs(P: Pinceau, cx: number, cy: number, rayons: number[], sens: 1 | -1, r: number, ouverture: number) {
  rayons.forEach((R, k) => {
    const n = Math.max(6, Math.round((2 * ouverture * R) / 2.2));
    for (let i = 0; i <= n; i++) {
      const a = -ouverture + (2 * ouverture * i) / n;
      P.point(cx + sens * R * Math.cos(a), cy + R * Math.sin(a), r, "rose", (0.35 * k) / rayons.length);
    }
  });
}
function papillon(P: Pinceau, { x, y }: { x: number; y: number }) {
  for (const s of [-1, 1]) {
    aplat(P, [[x, y - 2], [x + s * 17, y - 15], [x + s * 20, y - 3], [x, y + 1]], "gris", { d: 1.2, r: 0.65, fond: 0.5, bord: 2 });
    aplat(P, [[x, y + 1], [x + s * 15, y + 5], [x + s * 9, y + 15], [x, y + 5]], "gris", { d: 1.2, r: 0.65, fond: 0.5, bord: 2 });
    P.ligne(x, y - 8, x + s * 5, y - 15, { pas: 1.4, r: 0.6, c: "encre" });
  }
  P.ligne(x, y - 8, x, y + 12, { pas: 1.2, r: 1.2, c: "encre" });
}
function poisson(P: Pinceau, { x, y }: { x: number; y: number }) {
  P.semer((px, py) => ((px - x) / 15) ** 2 + ((py - y) / 7) ** 2 <= 1, [x - 15, y - 7, x + 15, y + 7], { d: 1.2, r: 0.65, c: "gris" });
  aplat(P, [[x + 12, y], [x + 24, y - 8], [x + 22, y], [x + 24, y + 8]], "gris", { d: 1.2, r: 0.65, fond: 0.6, bord: 2 });
  P.point(x - 8, y - 2, 1.3, "encre");
}

export const dessin: Dessin = (P) => {
  // Le décor : la surface de la mer, qui sépare l'air de l'eau.
  for (let x = 18; x <= 342; x += 3) P.point(x, MER + 2.5 * Math.sin(x * 0.08), 0.7, "bleu");
  // Dans l'air : la chauve-souris crie, le papillon renvoie l'écho.
  P.etape("souffle");
  aplat(P, place(CHAUVE, BAT.x, BAT.y), "encre", { d: 1.3, r: 0.7, fond: 0.2, bord: 2 });
  P.trace(place(CHAUVE, BAT.x, BAT.y) as [number, number][], { ferme: true, pas: 1.7, r: 0.75, c: "encre", t0: 0, t1: 0.25 });
  P.semer((x, y) => ((x - BAT.x) / 7) ** 2 + ((y - BAT.y - 4) / 15) ** 2 <= 1, [BAT.x - 7, BAT.y - 11, BAT.x + 7, BAT.y + 19], { d: 1.1, r: 0.8, c: "encre" });
  for (const s of [-1, 1]) for (const [x, y] of DOIGTS) P.ligne(BAT.x + s * 12, BAT.y - 7, BAT.x + s * x, BAT.y + y, { pas: 1.6, r: 0.75, c: "encre" });
  P.etape("goutte");
  arcs(P, BAT.x, BAT.y - 6, [78, 98, 118], 1, 1.1, 0.3);
  P.etape("goutte");
  papillon(P, PAPILLON);
  P.etape("goutte");
  arcs(P, PAPILLON.x, PAPILLON.y, [28, 44, 60], -1, 0.75, 0.4);
  // Sous l'eau : le dauphin fait de même avec un poisson.
  P.etape("souffle");
  aplat(P, place(DAUPHIN, DAU.x, DAU.y), "encre", { d: 1.3, r: 0.7, fond: 0.25, bord: 2 });
  P.trace(place(DAUPHIN, DAU.x, DAU.y) as [number, number][], { ferme: true, pas: 1.7, r: 0.75, c: "encre", t0: 0, t1: 0.25 });
  P.ligne(DAU.x + 46, DAU.y + 2.5, DAU.x + 58, DAU.y + 3, { pas: 1.3, r: 0.8, c: "encre" });
  P.point(DAU.x + 36, DAU.y - 3, 1.6, "encre");
  P.etape("goutte");
  arcs(P, DAU.x + 38, DAU.y - 4, [42, 62, 82], 1, 1.1, 0.3);
  P.etape("goutte");
  poisson(P, POISSON);
  P.etape("carillon");
  arcs(P, POISSON.x - 14, POISSON.y, [26, 42, 58], -1, 0.75, 0.4);
};

// Le son court le long des arcs ; la chauve-souris bat des ailes, la queue du dauphin bat.
export const vie: Vie = vies.selon(
  [(p) => p.c === "rose", vies.vague({ v: 80, long: 300, ampl: 0.8, large: 300 })],
  [(p) => p.e === 1, (p, _i, t) => [0, -0.07 * Math.abs(p.x - BAT.x) * Math.sin(t * 3.2), 1, 1]],
  [(p) => p.e === 5, (p, _i, t) => [0, p.x < DAU.x - 20 ? 4 * ((DAU.x - 20 - p.x) / 38) ** 2 * Math.sin(t * 2.4) : 0, 1, 1]],
);
