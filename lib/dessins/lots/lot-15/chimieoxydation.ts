/* fd292562-73e7-4714-8163-f2102ccc11c6 — Quel gaz, quasi absent de l'atmosphère de la jeune Terre, a commencé à s'y accumuler il y a environ 2,4 milliards d'années, sous l'effet des cyanobactéries ? → Le dioxygène. Le dioxygène de l'air au fil du temps : à plat au ras du sol, puis la marche d'il y a 2,4 milliards d'années, et l'air qui s'en remplit. */
import { type Dessin, type Vie } from "@/lib/dessins/pinceaux";
export const nom = "chimieoxydation";

// Le temps va de gauche à droite ; la marche est à XM.
const SOL = 196, BAS = 190, HAUT = 82, XM = 206;
const courbe = (x: number) => BAS - (BAS - HAUT) / (1 + Math.exp(-(x - XM) / 4.5));

export const dessin: Dessin = (P) => {
  // Le décor : la flèche du temps.
  P.ligne(24, SOL, 334, SOL, { pas: 3.2, r: 0.6, c: "pale" });
  P.ligne(334, SOL, 327, SOL - 5, { pas: 2, r: 0.6, c: "pale" });
  P.ligne(334, SOL, 327, SOL + 5, { pas: 2, r: 0.6, c: "pale" });
  // Longtemps, presque rien dans l'air.
  P.etape("goutte");
  for (let x = 30; x < XM - 12; x += 2.2) P.point(x, courbe(x), 0.9, "gris", (0.35 * (x - 30)) / (XM - 42));
  // Il y a 2,4 milliards d'années, la marche.
  P.etape("tonnerre");
  const pts: [number, number][] = [];
  for (let x = XM - 12; x <= XM + 14; x += 0.25) pts.push([x, courbe(x)]);
  P.trace(pts, { pas: 2, r: 1.05, c: "rose", t0: 0, t1: 0.25 });
  P.ligne(XM, SOL - 4, XM, SOL + 4, { pas: 1.5, r: 0.8, c: "encre" });
  P.texte(XM, SOL + 22, "il y a 2,4 milliards d'années", { police: "sans", gras: true, taille: 13, c: "encre" });
  // L'air s'en remplit.
  P.etape("carillon");
  for (let x = XM + 14; x <= 322; x += 2.2) P.point(x, courbe(x), 1.05, "rose", (0.25 * (x - XM)) / (322 - XM));
  P.semer((x, y) => x > XM + 4 && y > courbe(x) + 5 && y < SOL - 5, [XM, HAUT, 322, SOL], { d: 6.5, r: 0.8, c: "rose", proba: () => 0.75, t: (x) => 0.1 + (0.3 * (x - XM)) / (322 - XM) });
  P.texte(276, HAUT - 26, "O₂", { police: "titre", taille: 34, c: "rose" });
};

// Le dioxygène de l'air remue doucement, chaque grain à son rythme ; la courbe reste en place.
export const vie: Vie = (p, _i, t) => {
  if (p.e !== 3 || p.y < courbe(p.x) + 4) return [0, 0, 1, 1];
  const ph = p.x * 0.37 + p.y * 0.61;
  return [1.6 * Math.sin(t * 0.9 + ph), 1.6 * Math.cos(t * 0.7 + ph * 1.3), 1, 1];
};
